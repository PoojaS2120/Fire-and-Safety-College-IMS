
// const mongoose = require('mongoose');
// const PDFDocument = require('pdfkit');
// const M = require('../models/accountModels');
// const Payment = require('../../fees/models/Payment');
// const Sequence = require('../../courses/models/Sequence');

// const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });
// const round2 = (n) => Math.round(Number(n) * 100) / 100;

// const assertId = (id) => {
//   if (!mongoose.isValidObjectId(id)) throw fail(400, 'Invalid ID');
// };

// const toAmount = (value) => {
//   const n = round2(value);
//   if (!Number.isFinite(n) || n <= 0) throw fail(400, 'amount must be greater than zero');
//   return n;
// };

// const nextNumber = async (prefix) => {
//   const year = new Date().getFullYear();
//   const seq = await Sequence.getNextSequence(`${prefix}_${year}`);
//   return `${prefix}-${year}-${String(seq).padStart(5, '0')}`;
// };

// // ?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD (IST)
// const dateRange = (query = {}, field = 'date') => {
//   const range = {};
//   if (query.fromDate) range.$gte = new Date(`${query.fromDate}T00:00:00.000+05:30`);
//   if (query.toDate) range.$lte = new Date(`${query.toDate}T23:59:59.999+05:30`);
//   if (Object.values(range).some((d) => Number.isNaN(d.getTime()))) {
//     throw fail(400, 'Dates must be YYYY-MM-DD');
//   }
//   return Object.keys(range).length ? { [field]: range } : {};
// };

// // ---------- Salary ----------
// const createSalaryEntry = async (body, userId) => {
//   assertId(body.salary_master_id);
//   const master = await M.SalaryMaster.findOne({ _id: body.salary_master_id, status: 'active' });
//   if (!master) throw fail(404, 'Active salary master not found');

//   const basic = round2(body.basic ?? master.basic);
//   const allowances = round2(body.allowances ?? master.allowances);
//   const deductions = round2(body.deductions ?? master.deductions);
//   const net = toAmount(basic + allowances - deductions);

//   // unique index blocks paying the same month twice (returns 409)
//   return M.SalaryEntry.create({
//     salary_master_id: master._id,
//     staff_name: master.staff_name,
//     month: body.month,
//     basic,
//     allowances,
//     deductions,
//     net,
//     paid_date: body.paid_date,
//     mode: body.mode,
//     created_by: userId,
//   });
// };

// // ---------- Advances ----------
// // Atomic: an advance can never be over-adjusted, even by two users at once.
// const useAdvance = async (advanceId, amount) => {
//   assertId(advanceId);
//   const updated = await M.Advance.findOneAndUpdate(
//     {
//       _id: advanceId,
//       status: 'open',
//       $expr: {
//         $lte: [{ $add: ['$adjusted_amount', '$returned_amount', amount] }, { $add: ['$amount', 0.001] }],
//       },
//     },
//     { $inc: { adjusted_amount: amount } },
//     { returnDocument: 'after' }
//   );
//   if (!updated) throw fail(400, 'Advance not found, closed, or balance is not enough');
//   if (round2(updated.amount - updated.adjusted_amount - updated.returned_amount) === 0) {
//     updated.status = 'closed';
//     await updated.save();
//   }
// };

// const releaseAdvance = (advanceId, amount) =>
//   M.Advance.updateOne({ _id: advanceId }, { $inc: { adjusted_amount: -amount }, $set: { status: 'open' } });

// // Unused cash handed back: closes the advance.
// const returnAdvance = async (id) => {
//   assertId(id);
//   const advance = await M.Advance.findOne({ _id: id, status: 'open' });
//   if (!advance) throw fail(404, 'Open advance not found');
//   advance.returned_amount = round2(advance.amount - advance.adjusted_amount);
//   advance.returned_at = new Date();
//   advance.status = 'closed';
//   return advance.save();
// };

// // ---------- Expenses ----------
// const createExpense = async (body, userId) => {
//   assertId(body.expense_type_id);
//   const type = await M.ExpenseMaster.findOne({ _id: body.expense_type_id, status: 'active' });
//   if (!type) throw fail(404, 'Active expense type not found');
//   const amount = toAmount(body.amount);
//   if (!String(body.reason || '').trim()) throw fail(400, 'reason is required');

//   const data = {
//     expense_no: await nextNumber('EXP'),
//     expense_type_id: type._id,
//     amount,
//     reason: body.reason,
//     date: body.date,
//     mode: body.mode,
//     advance_id: body.advance_id || null,
//     created_by: userId,
//   };

//   if (data.advance_id) await useAdvance(data.advance_id, amount);
//   try {
//     return await M.Expense.create(data);
//   } catch (err) {
//     if (data.advance_id) await releaseAdvance(data.advance_id, amount);
//     throw err;
//   }
// };

// // ---------- Verification (expenses and vouchers) ----------
// const verify = async (Model, id, { status, remark }, userId) => {
//   assertId(id);
//   if (!['verified', 'rejected'].includes(status)) throw fail(400, 'status must be verified or rejected');
//   const row = await Model.findOneAndUpdate(
//     { _id: id, status: 'pending' },
//     { status, verify_remark: remark, verified_by: userId, verified_at: new Date() },
//     { returnDocument: 'after' }
//   );
//   if (!row) throw fail(409, 'Record not found or already checked');
//   if (status === 'rejected' && row.advance_id) await releaseAdvance(row.advance_id, row.amount);
//   return row;
// };

// const createVoucher = async (body, userId) => {
//   if (!['contra', 'cash'].includes(body.type)) throw fail(400, 'type must be contra or cash');
//   if (body.type === 'cash' && !['in', 'out'].includes(body.direction)) {
//     throw fail(400, 'Cash voucher needs direction: in or out');
//   }
//   return M.Voucher.create({
//     voucher_no: await nextNumber(body.type === 'contra' ? 'CON' : 'CSH'),
//     type: body.type,
//     direction: body.type === 'cash' ? body.direction : null,
//     from_account: body.from_account,
//     to_account: body.to_account,
//     amount: toAmount(body.amount),
//     date: body.date,
//     narration: body.narration,
//     created_by: userId,
//   });
// };

// // ---------- Ledger (built from the source records, so it never goes stale) ----------
// // ?date=YYYY-MM-DD (day book) or ?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
// const getLedger = async (query) => {
//   const period = query.date ? { fromDate: query.date, toDate: query.date } : query;
//   if (!period.fromDate || !period.toDate) throw fail(400, 'date, or fromDate and toDate, are required');
//   const start = dateRange(period, 'date').date.$gte;

//   // Opening balance = everything recorded before the first day, so it always
//   // equals the previous day's closing balance.
//   const [entries, earlier] = await Promise.all([
//     ledgerEntries((field) => dateRange(period, field)),
//     ledgerEntries((field) => ({ [field]: { $lt: start } })),
//   ]);

//   const total = (rows, key) => round2(rows.reduce((s, e) => s + e[key], 0));
//   const totalIn = total(entries, 'money_in');
//   const totalOut = total(entries, 'money_out');
//   const opening = round2(total(earlier, 'money_in') - total(earlier, 'money_out'));

//   // newest first: by day, then by the time the entry was made
//   const day = (d) => new Date(new Date(d).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
//   entries.sort((a, b) => day(b.date).localeCompare(day(a.date)) || b.entered_at - a.entered_at);

//   return {
//     entries: entries.map(({ entered_at, ...e }) => e),
//     total_in: totalIn,
//     total_out: totalOut,
//     net: round2(totalIn - totalOut),
//     opening_balance: opening,
//     closing_balance: round2(opening + totalIn - totalOut),
//   };
// };

// // All ledger rows matching range(dateField)
// const ledgerEntries = async (range) => {
//   const [fees, manual, salaries, expenses, vouchers, advances, returns] = await Promise.all([
//     Payment.find({ status: 'active', ...range('payment_date') }).populate('student_id', 'full_name').lean(),
//     M.LedgerEntry.find(range('date')).lean(),
//     M.SalaryEntry.find(range('paid_date')).lean(),
//     // expenses paid from an advance are excluded: that cash already left
//     M.Expense.find({ status: { $ne: 'rejected' }, advance_id: null, ...range('date') })
//       .populate('expense_type_id', 'name')
//       .lean(),
//     M.Voucher.find({ status: 'verified', ...range('date') }).lean(),
//     M.Advance.find(range('date')).lean(),
//     M.Advance.find({ returned_amount: { $gt: 0 }, ...range('returned_at') }).lean(),
//   ]);

//   // particulars: single-line text. ref_no, name, description: the same entry as separate columns.
//   const row = ({
//     date, source, particulars, ref_no = '', name = '', description = '',
//     money_in = 0, money_out = 0, transfer = 0, entered_at,
//   }) => ({
//     date, source, particulars, ref_no, name, description, money_in, money_out, transfer,
//     entered_at: new Date(entered_at || date).getTime(),
//   });
//   const join = (...parts) => parts.filter(Boolean).join(' | ');

//   const entries = [
//     ...fees.map((p) => row({
//       date: p.payment_date,
//       source: 'fees',
//       entered_at: p.createdAt,
//       particulars: p.receipt_no,
//       ref_no: p.receipt_no,
//       name: p.student_id?.full_name,
//       description: p.student_id?.full_name ? `Fees received from ${p.student_id.full_name}` : 'Fees received',
//       money_in: round2(p.amount + (p.surcharge_amount || 0)),
//     })),
//     ...manual.map((e) => row({
//       date: e.date,
//       source: 'manual',
//       entered_at: e.createdAt,
//       particulars: `${e.account_name} ${e.narration || ''}`.trim(),
//       name: e.account_name,
//       description: e.narration,
//       money_in: e.direction === 'in' ? e.amount : 0,
//       money_out: e.direction === 'out' ? e.amount : 0,
//     })),
//     ...salaries.map((s) => row({
//       date: s.paid_date,
//       source: 'salary',
//       entered_at: s.createdAt,
//       particulars: `${s.staff_name} ${s.month}`,
//       name: s.staff_name,
//       description: `Salary for ${s.month}`,
//       money_out: s.net,
//     })),
//     ...expenses.map((e) => row({
//       date: e.date,
//       source: 'expense',
//       entered_at: e.createdAt,
//       particulars: `${e.expense_no} ${e.reason}`,
//       ref_no: e.expense_no,
//       description: join(e.expense_type_id?.name, e.reason),
//       money_out: e.amount,
//     })),
//     ...vouchers.map((v) => row({
//       date: v.date,
//       source: v.type,
//       entered_at: v.createdAt,
//       particulars: `${v.voucher_no}: ${v.from_account} -> ${v.to_account}`,
//       ref_no: v.voucher_no,
//       // the other party: who paid us (in) or who we paid (out); contra has none
//       name: v.direction === 'in' ? v.from_account : v.direction === 'out' ? v.to_account : '',
//       description: join(`${v.from_account} -> ${v.to_account}`, v.narration),
//       money_in: v.direction === 'in' ? v.amount : 0,
//       money_out: v.direction === 'out' ? v.amount : 0,
//       transfer: v.type === 'contra' ? v.amount : 0,
//     })),
//     ...advances.map((a) => row({
//       date: a.date,
//       source: 'advance',
//       entered_at: a.createdAt,
//       particulars: `${a.advance_no} ${a.given_to}`,
//       ref_no: a.advance_no,
//       name: a.given_to,
//       description: join('Advance cash given', a.purpose),
//       money_out: a.amount,
//     })),
//     ...returns.map((a) => row({
//       date: a.returned_at,
//       source: 'advance_return',
//       entered_at: a.returned_at,
//       particulars: `${a.advance_no} ${a.given_to}`,
//       ref_no: a.advance_no,
//       name: a.given_to,
//       description: 'Unused advance cash returned',
//       money_in: a.returned_amount,
//     })),
//   ];
//   return entries;
// };

// // ---------- Weekly / monthly expense ledger ----------
// const getExpenseSummary = (query) => {
//   const unit = query.period === 'week' ? 'week' : 'month';
//   return M.Expense.aggregate([
//     { $match: { status: { $ne: 'rejected' }, ...dateRange(query) } },
//     {
//       $group: {
//         _id: {
//           period_start: { $dateTrunc: { date: '$date', unit, timezone: 'Asia/Kolkata', startOfWeek: 'monday' } },
//           type: '$expense_type_id',
//         },
//         total: { $sum: '$amount' },
//         count: { $sum: 1 },
//       },
//     },
//     { $lookup: { from: M.ExpenseMaster.collection.name, localField: '_id.type', foreignField: '_id', as: 't' } },
//     {
//       $project: {
//         _id: 0,
//         period_start: { $dateToString: { date: '$_id.period_start', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } },
//         expense_type: { $first: '$t.name' },
//         total: { $round: ['$total', 2] },
//         count: 1,
//       },
//     },
//     { $sort: { period_start: -1, expense_type: 1 } },
//   ]);
// };

// // ---------- Expense print ----------
// const expensePdf = async (id) => {
//   assertId(id);
//   const e = await M.Expense.findById(id).populate('expense_type_id', 'name');
//   if (!e) throw fail(404, 'Expense not found');

//   const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 36 });
//   doc.font('Helvetica-Bold').fontSize(12)
//     .text('SAHYADRI COLLEGE OF FIRE ENGINEERING AND SAFETY MANAGEMENT', { align: 'center' });
//   doc.fontSize(11).moveDown(0.5).text('EXPENSE VOUCHER', { align: 'center' }).moveDown();
//   doc.font('Helvetica').fontSize(10);
//   [
//     ['Expense No.', e.expense_no],
//     ['Date', e.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })],
//     ['Type', e.expense_type_id?.name || '-'],
//     ['Amount', `Rs. ${e.amount.toFixed(2)}`],
//     ['Mode', e.mode.toUpperCase()],
//     ['Reason', e.reason],
//     ['Status', e.status.toUpperCase()],
//     ['Attachments', String(e.documents.length)],
//   ].forEach(([label, value]) => doc.text(`${label}: ${value}`).moveDown(0.3));
//   doc.moveDown(2);
//   const y = doc.y;
//   doc.text('Received By', 36, y);
//   doc.text('Authorized Signature', 36, y, { align: 'right' });
//   doc.end();
//   return doc;
// };

// module.exports = {
//   fail,
//   assertId,
//   toAmount,
//   nextNumber,
//   dateRange,
//   createSalaryEntry,
//   createExpense,
//   createVoucher,
//   returnAdvance,
//   verify,
//   getLedger,
//   getExpenseSummary,
//   expensePdf,
// };

const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const M = require('../models/accountModels');
const Payment = require('../../fees/models/Payment');
const Sequence = require('../../courses/models/Sequence');

const fail = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const round2 = (n) => Math.round(Number(n) * 100) / 100;

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(400, 'Invalid ID');
};

const toAmount = (value) => {
  const n = round2(value);
  if (!Number.isFinite(n) || n <= 0) throw fail(400, 'amount must be greater than zero');
  return n;
};

const nextNumber = async (prefix) => {
  const year = new Date().getFullYear();
  const seq = await Sequence.getNextSequence(`${prefix}_${year}`);
  return `${prefix}-${year}-${String(seq).padStart(5, '0')}`;
};

// ?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD (IST)
const dateRange = (query = {}, field = 'date') => {
  const range = {};
  if (query.fromDate) range.$gte = new Date(`${query.fromDate}T00:00:00.000+05:30`);
  if (query.toDate) range.$lte = new Date(`${query.toDate}T23:59:59.999+05:30`);
  if (Object.values(range).some((d) => Number.isNaN(d.getTime()))) {
    throw fail(400, 'Dates must be YYYY-MM-DD');
  }
  return Object.keys(range).length ? { [field]: range } : {};
};

// ---------- Salary ----------
const createSalaryEntry = async (body, userId) => {
  assertId(body.salary_master_id);
  const master = await M.SalaryMaster.findOne({ _id: body.salary_master_id, status: 'active' });
  if (!master) throw fail(404, 'Active salary master not found');

  const basic = round2(body.basic ?? master.basic);
  const allowances = round2(body.allowances ?? master.allowances);
  const deductions = round2(body.deductions ?? master.deductions);
  // also rejects text such as "abc", which would otherwise become NaN
  if (![allowances, deductions].every((n) => Number.isFinite(n) && n >= 0)) {
    throw fail(400, 'allowances and deductions must be numbers, 0 or more');
  }
  const net = toAmount(basic + allowances - deductions);

  // unique index blocks paying the same month twice (returns 409)
  return M.SalaryEntry.create({
    salary_master_id: master._id,
    staff_name: master.staff_name,
    month: body.month,
    basic,
    allowances,
    deductions,
    allowance_reason: body.allowance_reason,
    deduction_reason: body.deduction_reason,
    net,
    paid_date: body.paid_date,
    mode: body.mode,
    created_by: userId,
  });
};

// ---------- Advances ----------
// Atomic: an advance can never be over-adjusted, even by two users at once.
const useAdvance = async (advanceId, amount) => {
  assertId(advanceId);
  const updated = await M.Advance.findOneAndUpdate(
    {
      _id: advanceId,
      status: 'open',
      $expr: {
        $lte: [{ $add: ['$adjusted_amount', '$returned_amount', amount] }, { $add: ['$amount', 0.001] }],
      },
    },
    { $inc: { adjusted_amount: amount } },
    { returnDocument: 'after' }
  );
  if (!updated) throw fail(400, 'Advance not found, closed, or balance is not enough');
  if (round2(updated.amount - updated.adjusted_amount - updated.returned_amount) === 0) {
    updated.status = 'closed';
    await updated.save();
  }
};

const releaseAdvance = (advanceId, amount) =>
  M.Advance.updateOne({ _id: advanceId }, { $inc: { adjusted_amount: -amount }, $set: { status: 'open' } });

// Unused cash handed back: closes the advance.
const returnAdvance = async (id) => {
  assertId(id);
  const advance = await M.Advance.findOne({ _id: id, status: 'open' });
  if (!advance) throw fail(404, 'Open advance not found');
  advance.returned_amount = round2(advance.amount - advance.adjusted_amount);
  advance.returned_at = new Date();
  advance.status = 'closed';
  return advance.save();
};

// ---------- Expenses ----------
const createExpense = async (body, userId) => {
  assertId(body.expense_type_id);
  const type = await M.ExpenseMaster.findOne({ _id: body.expense_type_id, status: 'active' });
  if (!type) throw fail(404, 'Active expense type not found');
  const amount = toAmount(body.amount);
  if (!String(body.reason || '').trim()) throw fail(400, 'reason is required');

  const data = {
    expense_no: await nextNumber('EXP'),
    expense_type_id: type._id,
    amount,
    reason: body.reason,
    date: body.date,
    mode: body.mode,
    advance_id: body.advance_id || null,
    created_by: userId,
  };

  if (data.advance_id) await useAdvance(data.advance_id, amount);
  try {
    return await M.Expense.create(data);
  } catch (err) {
    if (data.advance_id) await releaseAdvance(data.advance_id, amount);
    throw err;
  }
};

// ---------- Verification (expenses and vouchers) ----------
const verify = async (Model, id, { status, remark }, userId) => {
  assertId(id);
  if (!['verified', 'rejected'].includes(status)) throw fail(400, 'status must be verified or rejected');
  const row = await Model.findOneAndUpdate(
    { _id: id, status: 'pending' },
    { status, verify_remark: remark, verified_by: userId, verified_at: new Date() },
    { returnDocument: 'after' }
  );
  if (!row) throw fail(409, 'Record not found or already checked');
  if (status === 'rejected' && row.advance_id) await releaseAdvance(row.advance_id, row.amount);
  return row;
};

const createVoucher = async (body, userId) => {
  if (!['contra', 'cash'].includes(body.type)) throw fail(400, 'type must be contra or cash');
  if (body.type === 'cash' && !['in', 'out'].includes(body.direction)) {
    throw fail(400, 'Cash voucher needs direction: in or out');
  }
  return M.Voucher.create({
    voucher_no: await nextNumber(body.type === 'contra' ? 'CON' : 'CSH'),
    type: body.type,
    direction: body.type === 'cash' ? body.direction : null,
    from_account: body.from_account,
    to_account: body.to_account,
    amount: toAmount(body.amount),
    date: body.date,
    narration: body.narration,
    created_by: userId,
  });
};

// ---------- Ledger (built from the source records, so it never goes stale) ----------
// ?date=YYYY-MM-DD (day book) or ?fromDate=YYYY-MM-DD&toDate=YYYY-MM-DD
const getLedger = async (query) => {
  const period = query.date ? { fromDate: query.date, toDate: query.date } : query;
  if (!period.fromDate || !period.toDate) throw fail(400, 'date, or fromDate and toDate, are required');
  const start = dateRange(period, 'date').date.$gte;

  // Opening balance = everything recorded before the first day, so it always
  // equals the previous day's closing balance.
  const [entries, earlier] = await Promise.all([
    ledgerEntries((field) => dateRange(period, field)),
    ledgerEntries((field) => ({ [field]: { $lt: start } })),
  ]);

  const total = (rows, key) => round2(rows.reduce((s, e) => s + e[key], 0));
  const totalIn = total(entries, 'money_in');
  const totalOut = total(entries, 'money_out');
  const opening = round2(total(earlier, 'money_in') - total(earlier, 'money_out'));

  // newest first: by day, then by the time the entry was made
  const day = (d) => new Date(new Date(d).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  entries.sort((a, b) => day(b.date).localeCompare(day(a.date)) || b.entered_at - a.entered_at);

  return {
    entries: entries.map(({ entered_at, ...e }) => e),
    total_in: totalIn,
    total_out: totalOut,
    net: round2(totalIn - totalOut),
    opening_balance: opening,
    closing_balance: round2(opening + totalIn - totalOut),
  };
};

// All ledger rows matching range(dateField)
const ledgerEntries = async (range) => {
  const [fees, manual, salaries, expenses, vouchers, advances, returns] = await Promise.all([
    Payment.find({ status: 'active', ...range('payment_date') }).populate('student_id', 'full_name').lean(),
    M.LedgerEntry.find(range('date')).lean(),
    M.SalaryEntry.find(range('paid_date')).lean(),
    // expenses paid from an advance are excluded: that cash already left
    M.Expense.find({ status: { $ne: 'rejected' }, advance_id: null, ...range('date') })
      .populate('expense_type_id', 'name')
      .lean(),
    M.Voucher.find({ status: 'verified', ...range('date') }).lean(),
    M.Advance.find(range('date')).lean(),
    M.Advance.find({ returned_amount: { $gt: 0 }, ...range('returned_at') }).lean(),
  ]);

  // particulars: single-line text. ref_no, name, description: the same entry as separate columns.
  const row = ({
    date, source, particulars, ref_no = '', name = '', description = '',
    money_in = 0, money_out = 0, transfer = 0, entered_at,
  }) => ({
    date, source, particulars, ref_no, name, description, money_in, money_out, transfer,
    entered_at: new Date(entered_at || date).getTime(),
  });
  const join = (...parts) => parts.filter(Boolean).join(' | ');

  const entries = [
    ...fees.map((p) => row({
      date: p.payment_date,
      source: 'fees',
      entered_at: p.createdAt,
      particulars: p.receipt_no,
      ref_no: p.receipt_no,
      name: p.student_id?.full_name,
      description: p.student_id?.full_name ? `Fees received from ${p.student_id.full_name}` : 'Fees received',
      money_in: round2(p.amount + (p.surcharge_amount || 0)),
    })),
    ...manual.map((e) => row({
      date: e.date,
      source: 'manual',
      entered_at: e.createdAt,
      particulars: `${e.account_name} ${e.narration || ''}`.trim(),
      name: e.account_name,
      description: e.narration,
      money_in: e.direction === 'in' ? e.amount : 0,
      money_out: e.direction === 'out' ? e.amount : 0,
    })),
    ...salaries.map((s) => row({
      date: s.paid_date,
      source: 'salary',
      entered_at: s.createdAt,
      particulars: `${s.staff_name} ${s.month}`,
      name: s.staff_name,
      description: `Salary for ${s.month}`,
      money_out: s.net,
    })),
    ...expenses.map((e) => row({
      date: e.date,
      source: 'expense',
      entered_at: e.createdAt,
      particulars: `${e.expense_no} ${e.reason}`,
      ref_no: e.expense_no,
      description: join(e.expense_type_id?.name, e.reason),
      money_out: e.amount,
    })),
    ...vouchers.map((v) => row({
      date: v.date,
      source: v.type,
      entered_at: v.createdAt,
      particulars: `${v.voucher_no}: ${v.from_account} -> ${v.to_account}`,
      ref_no: v.voucher_no,
      // the other party: who paid us (in) or who we paid (out); contra has none
      name: v.direction === 'in' ? v.from_account : v.direction === 'out' ? v.to_account : '',
      description: join(`${v.from_account} -> ${v.to_account}`, v.narration),
      money_in: v.direction === 'in' ? v.amount : 0,
      money_out: v.direction === 'out' ? v.amount : 0,
      transfer: v.type === 'contra' ? v.amount : 0,
    })),
    ...advances.map((a) => row({
      date: a.date,
      source: 'advance',
      entered_at: a.createdAt,
      particulars: `${a.advance_no} ${a.given_to}`,
      ref_no: a.advance_no,
      name: a.given_to,
      description: join('Advance cash given', a.purpose),
      money_out: a.amount,
    })),
    ...returns.map((a) => row({
      date: a.returned_at,
      source: 'advance_return',
      entered_at: a.returned_at,
      particulars: `${a.advance_no} ${a.given_to}`,
      ref_no: a.advance_no,
      name: a.given_to,
      description: 'Unused advance cash returned',
      money_in: a.returned_amount,
    })),
  ];
  return entries;
};

// ---------- Weekly / monthly expense ledger ----------
const getExpenseSummary = (query) => {
  const unit = query.period === 'week' ? 'week' : 'month';
  return M.Expense.aggregate([
    { $match: { status: { $ne: 'rejected' }, ...dateRange(query) } },
    {
      $group: {
        _id: {
          period_start: { $dateTrunc: { date: '$date', unit, timezone: 'Asia/Kolkata', startOfWeek: 'monday' } },
          type: '$expense_type_id',
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $lookup: { from: M.ExpenseMaster.collection.name, localField: '_id.type', foreignField: '_id', as: 't' } },
    {
      $project: {
        _id: 0,
        period_start: { $dateToString: { date: '$_id.period_start', format: '%Y-%m-%d', timezone: 'Asia/Kolkata' } },
        expense_type: { $first: '$t.name' },
        total: { $round: ['$total', 2] },
        count: 1,
      },
    },
    { $sort: { period_start: -1, expense_type: 1 } },
  ]);
};

// ---------- Expense print ----------
const expensePdf = async (id) => {
  assertId(id);
  const e = await M.Expense.findById(id).populate('expense_type_id', 'name');
  if (!e) throw fail(404, 'Expense not found');

  const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 36 });
  doc.font('Helvetica-Bold').fontSize(12)
    .text('SAHYADRI COLLEGE OF FIRE ENGINEERING AND SAFETY MANAGEMENT', { align: 'center' });
  doc.fontSize(11).moveDown(0.5).text('EXPENSE VOUCHER', { align: 'center' }).moveDown();
  doc.font('Helvetica').fontSize(10);
  [
    ['Expense No.', e.expense_no],
    ['Date', e.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })],
    ['Type', e.expense_type_id?.name || '-'],
    ['Amount', `Rs. ${e.amount.toFixed(2)}`],
    ['Mode', e.mode.toUpperCase()],
    ['Reason', e.reason],
    ['Status', e.status.toUpperCase()],
    ['Attachments', String(e.documents.length)],
  ].forEach(([label, value]) => doc.text(`${label}: ${value}`).moveDown(0.3));
  doc.moveDown(2);
  const y = doc.y;
  doc.text('Received By', 36, y);
  doc.text('Authorized Signature', 36, y, { align: 'right' });
  doc.end();
  return doc;
};

module.exports = {
  fail,
  assertId,
  toAmount,
  nextNumber,
  dateRange,
  createSalaryEntry,
  createExpense,
  createVoucher,
  returnAdvance,
  verify,
  getLedger,
  getExpenseSummary,
  expensePdf,
};