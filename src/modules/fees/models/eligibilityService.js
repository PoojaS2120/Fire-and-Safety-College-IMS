const mongoose = require('mongoose');
const StudentFee = require('../models/StudentFee');

const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const round2 = (n) => Math.round(n * 100) / 100;

exports.checkEligibility = async (studentId, { gateOnly = true } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw createError(400, 'Invalid student ID.');
  }

  const filter = { student_id: studentId };
  if (gateOnly) filter.is_eligibility_gate = true;

  const gateFees = await StudentFee.find(filter);
  if (gateFees.length === 0) {
    return { eligible: true, pending: [] };
  }

  const pending = gateFees.filter((f) => f.amount_paid < f.amount_due);
  return {
    eligible: pending.length === 0,
    pending: pending.map((f) => ({
      fee_name: f.fee_name,
      amount_due: f.amount_due,
      amount_paid: f.amount_paid,
      balance: Math.max(0, round2(f.amount_due - f.amount_paid)),
      due_date: f.due_date,
    })),
  };
};