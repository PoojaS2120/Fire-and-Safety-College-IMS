// const { buildOwnershipFilter } = require('../../../utils/ownershipFilter');
// const FacultyAssignment = require('../models/FacultyAssignment');
// const User = require('../../auth/models/User');
// const Course = require('../../courses/models/Course');
// const Batch = require('../../courses/models/Batch');

// // ==========================================================
// // 1. ASSIGN FACULTY
// // ==========================================================
// exports.assignFaculty = async (data) => {
//   const faculty = await User.findById(data.faculty_id).populate('role');
  
//   const isFacultyRole = faculty && faculty.role && faculty.role.name && faculty.role.name.toLowerCase() === 'faculty';

//   if (!faculty || !isFacultyRole) {
//     throw {
//       statusCode: 400,
//       message: 'Invalid faculty ID or user is not a faculty member',
//     };
//   }

//   if (!faculty.is_active) {
//     throw {
//       statusCode: 400,
//       message: 'Cannot assign an inactive faculty member',
//     };
//   }

//   const course = await Course.findOne({
//     _id: data.course_id,
//     status: 'active',
//   });
//   if (!course) {
//     throw {
//       statusCode: 400,
//       message: 'Course not found or inactive',
//     };
//   }

//   const batch = await Batch.findOne({
//     _id: data.batch_id,
//     course_id: data.course_id,
//     status: 'active',
//   });
//   if (!batch) {
//     throw {
//       statusCode: 400,
//       message: 'Batch not found, inactive, or does not belong to this course',
//     };
//   }

//   const existing = await FacultyAssignment.findOne({
//     faculty_id: data.faculty_id,
//     batch_id: data.batch_id,
//     subject: data.subject,
//   });

//   if (existing) {
//     throw {
//       statusCode: 409,
//       message: 'This faculty is already assigned to this batch and subject',
//     };
//   }

//   const assignment = await FacultyAssignment.create(data);

//   return await FacultyAssignment.findById(assignment._id)
//     .populate('faculty_id', 'name email phone')
//     .populate('course_id', 'name duration')
//     .populate('batch_id', 'name start_date end_date');
// };

// // ==========================================================
// // 2. LIST ASSIGNMENTS (UPDATED)
// // ==========================================================
// exports.getAssignments = async (query, user) => {
//   const filter = {};

//   // 🚨 CENTRALIZED OWNERSHIP FILTER
//   Object.assign(filter, buildOwnershipFilter(user, 'faculty_id', query));

//   if (query.course_id) filter.course_id = query.course_id;
//   if (query.batch_id) filter.batch_id = query.batch_id;
//   if (query.subject) filter.subject = query.subject;

//   return await FacultyAssignment.find(filter)
//     .populate('faculty_id', 'name email phone is_active')
//     .populate('course_id', 'name duration')
//     .populate('batch_id', 'name start_date end_date')
//     .sort({ createdAt: -1 });
// };

// // ==========================================================
// // 3. REMOVE ASSIGNMENT
// // ==========================================================
// exports.removeAssignment = async (assignmentId) => {
//   const assignment = await FacultyAssignment.findById(assignmentId);
//   if (!assignment) {
//     throw { statusCode: 404, message: 'Assignment not found' };
//   }

//   await FacultyAssignment.findByIdAndDelete(assignmentId);
//   return { message: 'Assignment removed successfully' };
// };

// // ==========================================================
// // 4. HELPER — Check if faculty is assigned
// // ==========================================================
// exports.isFacultyAssigned = async (facultyId, courseId, batchId, subject) => {
//   const assignment = await FacultyAssignment.findOne({
//     faculty_id: facultyId,
//     course_id: courseId,
//     batch_id: batchId,
//     subject,
//   });
//   return !!assignment;
// };
const { buildOwnershipFilter } = require('../../../utils/ownershipFilter');
const FacultyAssignment = require('../models/FacultyAssignment');
const User = require('../../auth/models/User');
const Course = require('../../courses/models/Course');
const Batch = require('../../courses/models/Batch');

// ==========================================================
// 1. ASSIGN FACULTY
// ==========================================================
exports.assignFaculty = async (data) => {
  const faculty = await User.findById(data.faculty_id).populate('role');

  const isFacultyRole =
    faculty &&
    faculty.role &&
    faculty.role.name &&
    faculty.role.name.toLowerCase() === 'faculty';

  if (!faculty || !isFacultyRole) {
    throw {
      statusCode: 400,
      message: 'Invalid faculty ID or user is not a faculty member',
    };
  }

  if (!faculty.is_active) {
    throw {
      statusCode: 400,
      message: 'Cannot assign an inactive faculty member',
    };
  }

  const course = await Course.findOne({
    _id: data.course_id,
    status: 'active',
  });
  if (!course) {
    throw {
      statusCode: 400,
      message: 'Course not found or inactive',
    };
  }

  const batch = await Batch.findOne({
    _id: data.batch_id,
    course_id: data.course_id,
    status: 'active',
  });
  if (!batch) {
    throw {
      statusCode: 400,
      message: 'Batch not found, inactive, or does not belong to this course',
    };
  }

  const existing = await FacultyAssignment.findOne({
    faculty_id: data.faculty_id,
    batch_id: data.batch_id,
    subject: data.subject,
  });

  if (existing) {
    throw {
      statusCode: 409,
      message: 'This faculty is already assigned to this batch and subject',
    };
  }

  const assignment = await FacultyAssignment.create(data);

  return await FacultyAssignment.findById(assignment._id)
    .populate('faculty_id', 'name email phone')
    .populate('course_id', 'name duration')
    .populate('batch_id', 'name start_date end_date');
};

// ==========================================================
// 2. LIST ASSIGNMENTS
// ==========================================================
// Scope is decided by the central ownership filter:
//  - faculty role                         -> only their own assignments
//  - super_admin / office_staff / '*'     -> all
//  - any user holding the view permission -> all (custom role or user-level override)
exports.getAssignments = async (query, user) => {
  const filter = buildOwnershipFilter(
    user,
    'faculty_id',
    query,
    'course_master.faculty_assignments.view'
  );

  if (query.course_id) filter.course_id = query.course_id;
  if (query.batch_id) filter.batch_id = query.batch_id;
  if (query.subject) filter.subject = query.subject;

  return await FacultyAssignment.find(filter)
    .populate('faculty_id', 'name email phone is_active')
    .populate('course_id', 'name duration')
    .populate('batch_id', 'name start_date end_date')
    .sort({ createdAt: -1 });
};

// ==========================================================
// 3. REMOVE ASSIGNMENT
// ==========================================================
exports.removeAssignment = async (assignmentId) => {
  const assignment = await FacultyAssignment.findById(assignmentId);
  if (!assignment) {
    throw { statusCode: 404, message: 'Assignment not found' };
  }

  await FacultyAssignment.findByIdAndDelete(assignmentId);
  return { message: 'Assignment removed successfully' };
};

// ==========================================================
// 4. HELPER — Check if faculty is assigned
// ==========================================================
exports.isFacultyAssigned = async (facultyId, courseId, batchId, subject) => {
  const assignment = await FacultyAssignment.findOne({
    faculty_id: facultyId,
    course_id: courseId,
    batch_id: batchId,
    subject,
  });
  return !!assignment;
};