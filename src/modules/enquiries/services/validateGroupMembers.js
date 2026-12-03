
const mongoose = require('mongoose');
const Enquiry = require('../models/Enquiry');
const Student = require('../../students/models/Student');
const ConcessionMaster = require('../../fees/models/ConcessionMaster');

async function validateGroupMembers({
  enquiryIds = [],
  studentIds = [],
  concessionId,
  currentStudentId,
}) {
  const errors = [];

  // Validate input arrays
  if (!Array.isArray(enquiryIds) || !Array.isArray(studentIds)) {
    return {
      valid: false,
      errors: ['Group enquiry IDs and student IDs must be arrays'],
    };
  }

  // Validate concession ID
  if (!mongoose.isValidObjectId(concessionId)) {
    return {
      valid: false,
      errors: ['Invalid concession ID'],
    };
  }

  const concession = await ConcessionMaster.findById(concessionId).lean();

  if (!concession) {
    return {
      valid: false,
      errors: ['Concession not found'],
    };
  }

  if (concession.status !== 'active') {
    errors.push('Selected concession is inactive');
  }

  if (concession.concession_type !== 'group') {
    errors.push('Selected concession is not a group concession');
  }

  // Validate IDs and remove duplicates
  const uniqueEnquiryIds = [...new Set(enquiryIds.map(String))];
  const uniqueStudentIds = [...new Set(studentIds.map(String))];

  if (uniqueEnquiryIds.length !== enquiryIds.length) {
    errors.push('Duplicate group enquiry IDs are not allowed');
  }

  if (uniqueStudentIds.length !== studentIds.length) {
    errors.push('Duplicate group student IDs are not allowed');
  }

  if (
    uniqueEnquiryIds.some((id) => !mongoose.isValidObjectId(id)) ||
    uniqueStudentIds.some((id) => !mongoose.isValidObjectId(id))
  ) {
    errors.push('One or more group member IDs are invalid');
  }

  if (currentStudentId) {
    if (!mongoose.isValidObjectId(currentStudentId)) {
      errors.push('Invalid current student ID');
    }

    if (uniqueStudentIds.includes(String(currentStudentId))) {
      errors.push('The current student cannot be selected as their own group member');
    }
  }

  if (errors.length) {
    return { valid: false, errors, concession };
  }

  // The currently admitted student is also a group member.
  const totalMembers =
    uniqueEnquiryIds.length +
    uniqueStudentIds.length +
    1;

  const minGroupSize = concession.min_students || 1;

  if (totalMembers < minGroupSize) {
    errors.push(
      `Minimum ${minGroupSize} members required (including the current student). Currently selected: ${totalMembers}`
    );
  }

  // Validate selected enquiries
  let enquiryDocs = [];

  if (uniqueEnquiryIds.length) {
    enquiryDocs = await Enquiry.find({
      _id: { $in: uniqueEnquiryIds },
    }).lean();

    if (enquiryDocs.length !== uniqueEnquiryIds.length) {
      errors.push('One or more group enquiries were not found');
    }

    for (const enquiry of enquiryDocs) {
      if (enquiry.converted_student_id) {
        errors.push(`Enquiry ${enquiry.name} is already admitted`);
      }
    }
  }

  // Validate selected students
  let studentDocs = [];

  if (uniqueStudentIds.length) {
    studentDocs = await Student.find({
      _id: { $in: uniqueStudentIds },
    }).lean();

    if (studentDocs.length !== uniqueStudentIds.length) {
      errors.push('One or more group students were not found');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    concession,
    enquiryDocs,
    studentDocs,
    totalMembers,
  };
}

module.exports = { validateGroupMembers };
