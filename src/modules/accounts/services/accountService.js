
// const XLSX = require('xlsx');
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
//   // also rejects text such as "abc", which would otherwise become NaN
//   if (![allowances, deductions].every((n) => Number.isFinite(n) && n >= 0)) {
//     throw fail(400, 'allowances and deductions must be numbers, 0 or more');
//   }
//   const net = toAmount(basic + allowances - deductions);

//   const data = {
//     salary_master_id: master._id,
//     staff_name: master.staff_name,
//     month: body.month,
//     basic,
//     allowances,
//     deductions,
//     allowance_reason: body.allowance_reason,
//     deduction_reason: body.deduction_reason,
//     net,
//     paid_date: body.paid_date || new Date(),
//     mode: body.mode || 'bank',
//     created_by: userId,
//   };

//   // A rejected entry can be paid again: it goes back to pending for a new check
//   if (body.month) {
//     const rejected = await M.SalaryEntry.findOneAndUpdate(
//       { salary_master_id: master._id, month: String(body.month), status: 'rejected' },
//       { ...data, status: 'pending', verified_by: null, verified_at: null, verify_remark: '' },
//       { returnDocument: 'after', runValidators: true }
//     );
//     if (rejected) return rejected;
//   }

//   // unique index blocks paying the same month twice (returns 409)
//   return M.SalaryEntry.create(data);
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

// // ---------- Verification (expenses, vouchers and salary entries) ----------
// const verify = async (Model, id, { status, remark }, userId) => {
//   assertId(id);
//   if (!['verified', 'rejected'].includes(status)) throw fail(400, 'status must be verified or rejected');
//   const row = await Model.findOneAndUpdate(
//     { _id: id, status: { $in: ['pending', null] } },   // null = old rows saved before the status field existed
//     { status, verify_remark: remark, verified_by: userId, verified_at: new Date() },
//     { returnDocument: 'after' }
//   );
//   if (!row) throw fail(409, 'Record not found or already checked');
//   if (status === 'rejected' && row.advance_id) await releaseAdvance(row.advance_id, row.amount);
//   return row;
// };

// const clean = (value) => String(value ?? '').trim();

// // Validates a voucher body and returns the fields to save (used by create and edit).
// const voucherData = async (body) => {
//   if (!['contra', 'cash'].includes(body.type)) throw fail(400, 'type must be contra or cash');
//   const data = {
//     type: body.type,
//     direction: null,
//     from_account: clean(body.from_account),
//     to_account: clean(body.to_account),
//     party_name: '',
//     place: '',
//     expense_type_id: null,
//     amount: toAmount(body.amount),
//   };
//   if (body.date) {
//     data.date = new Date(body.date);
//     if (Number.isNaN(data.date.getTime())) throw fail(400, 'date is not valid');
//   }

//   if (body.type === 'contra') {
//     if (!data.from_account || !data.to_account) throw fail(400, 'from_account and to_account are required');
//     if (data.from_account.toLowerCase() === data.to_account.toLowerCase()) {
//       throw fail(400, 'from_account and to_account must be different');
//     }
//     return data;
//   }

//   if (!['in', 'out'].includes(body.direction)) throw fail(400, 'Cash voucher needs direction: in or out');
//   const isIn = body.direction === 'in';
//   data.direction = body.direction;
//   data.party_name = clean(body.party_name) || (isIn ? data.from_account : data.to_account);
//   data.place = clean(body.place);
//   if (!data.party_name) throw fail(400, `party_name (${isIn ? 'received from' : 'paid to'}) is required`);
//   if (!data.place) throw fail(400, 'place is required');
//   data.from_account = isIn ? data.party_name : data.from_account || 'Cash';
//   data.to_account = isIn ? data.to_account || 'Cash' : data.party_name;

//   if (!isIn) {
//     if (!body.expense_type_id) throw fail(400, 'expense_type_id (expense head) is required');
//     assertId(body.expense_type_id);
//     const type = await M.ExpenseMaster.findOne({ _id: body.expense_type_id, status: 'active' });
//     if (!type) throw fail(404, 'Active expense type not found');
//     data.expense_type_id = type._id;
//   }
//   return data;
// };

// const createVoucher = async (body, userId) => {
//   const data = await voucherData(body);
//   // number is taken only after validation, so bad requests do not leave gaps
//   data.voucher_no = await nextNumber(data.type === 'contra' ? 'CON' : 'CSH');
//   return M.Voucher.create({ ...data, created_by: userId });
// };

// const getVoucher = async (id) => {
//   assertId(id);
//   const row = await M.Voucher.findById(id)
//     .populate('expense_type_id', 'name')
//     .populate('created_by', 'name')
//     .populate('verified_by', 'name');
//   if (!row) throw fail(404, 'Voucher not found');
//   return row;
// };

// // Pending or rejected vouchers can be corrected; they go back to pending. Verified ones are locked.
// const updateVoucher = async (id, body, user) => {
//   assertId(id);
//   const current = await M.Voucher.findById(id).lean();
//   if (!current) throw fail(404, 'Voucher not found');
//   if (current.status === 'verified') throw fail(409, 'A verified voucher cannot be changed');
//   if (user.role !== 'super_admin' && String(current.created_by) !== user.id) {
//     throw fail(403, 'Only the person who created this voucher can edit it');
//   }
//   // switching in <-> out swaps the sides, so the old account names must not carry over
//   const swapped = body.direction && body.direction !== current.direction;
//   const previous = swapped ? { ...current, from_account: '', to_account: '' } : current;
//   const data = await voucherData({ ...previous, ...body, type: current.type });
//   const row = await M.Voucher.findOneAndUpdate(
//     { _id: id, status: { $ne: 'verified' } },
//     { ...data, status: 'pending', verified_by: null, verified_at: null, verify_remark: '' },
//     { returnDocument: 'after', runValidators: true }
//   );
//   if (!row) throw fail(409, 'A verified voucher cannot be changed');
//   return row;
// };

// // Maker-checker: the creator cannot approve or reject their own voucher (Super Admin can).
// const verifyVoucher = async (id, body, user) => {
//   assertId(id);
//   const current = await M.Voucher.findById(id).select('created_by').lean();
//   if (!current) throw fail(404, 'Voucher not found');
//   if (user.role !== 'super_admin' && String(current.created_by) === user.id) {
//     throw fail(403, 'You cannot approve or reject a voucher you created');
//   }
//   if (body.status === 'rejected' && !clean(body.remark)) throw fail(400, 'remark is required to reject');
//   return verify(M.Voucher, id, body, user.id);
// };

// // Maker-checker: the creator cannot approve or reject their own salary entry (Super Admin can).
// const verifySalaryEntry = async (id, body, user) => {
//   assertId(id);
//   const current = await M.SalaryEntry.findById(id).select('created_by').lean();
//   if (!current) throw fail(404, 'Salary entry not found');
//   if (user.role !== 'super_admin' && String(current.created_by) === user.id) {
//     throw fail(403, 'You cannot approve or reject a salary entry you created');
//   }
//   if (body.status === 'rejected' && !clean(body.remark)) throw fail(400, 'remark is required to reject');
//   return verify(M.SalaryEntry, id, body, user.id);
// };

// const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
//   'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
// const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

// // Indian numbering: crore, lakh, thousand, hundred
// const words = (n) => {
//   if (n < 20) return ONES[n];
//   if (n < 100) return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
//   const [size, label] = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]
//     .find(([s]) => n >= s);
//   return [words(Math.floor(n / size)), label, words(n % size)].filter(Boolean).join(' ');
// };

// const amountInWords = (amount) => {
//   const total = Math.round(amount * 100);
//   const rupees = Math.floor(total / 100);
//   const paise = total % 100;
//   return [
//     'Rupees',
//     words(rupees) || 'Zero',
//     paise ? `and ${words(paise)} Paise` : '',
//     'Only',
//   ].filter(Boolean).join(' ');
// };

// const voucherPdf = async (id) => {
//   const v = await getVoucher(id);
//   const title = v.type === 'contra' ? 'CONTRA VOUCHER'
//     : v.direction === 'in' ? 'CASH RECEIPT VOUCHER' : 'CASH PAYMENT VOUCHER';

//   const lines = [
//     ['Voucher No.', v.voucher_no],
//     ['Date', v.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })],
//   ];
//   if (v.type === 'contra') {
//     lines.push(['From Account', v.from_account], ['To Account', v.to_account]);
//   } else {
//     lines.push(
//       [v.direction === 'in' ? 'Received From' : 'Paid To',
//         v.party_name || (v.direction === 'in' ? v.from_account : v.to_account)],
//       ['Place', v.place || '-']
//     );
//     if (v.direction === 'out') lines.push(['Expense Head', v.expense_type_id?.name || '-']);
//   }
//   lines.push(
//     ['Amount', `Rs. ${v.amount.toFixed(2)}`],
//     ['In Words', amountInWords(v.amount)],
//     ['Status', v.status.toUpperCase()],
//     ['Prepared By', v.created_by?.name || '-']
//   );
//   if (v.status !== 'pending') {
//     lines.push([v.status === 'verified' ? 'Approved By' : 'Rejected By', v.verified_by?.name || '-']);
//     if (v.verify_remark) lines.push(['Remark', v.verify_remark]);
//   }

//   const doc = new PDFDocument({ size: 'A5', margin: 36 });
//   doc.font('Helvetica-Bold').fontSize(11)
//     .text('SAHYADRI COLLEGE OF FIRE ENGINEERING AND SAFETY MANAGEMENT', { align: 'center' });
//   doc.moveDown(0.5).text(title, { align: 'center' }).moveDown();
//   doc.fontSize(10);
//   lines.forEach(([label, value]) => {
//     doc.font('Helvetica-Bold').text(`${label}: `, { continued: true })
//       .font('Helvetica').text(String(value)).moveDown(0.3);
//   });
//   doc.moveDown(3);
//   const y = doc.y;
//   const width = doc.page.width - 72;
//   doc.text(v.type === 'contra' ? 'Prepared By' : "Receiver's Signature", 36, y);
//   doc.text('Authorized Signature', 36, y, { width, align: 'right' });
//   doc.end();
//   return doc;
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
//     M.SalaryEntry.find({ status: { $ne: 'rejected' }, ...range('paid_date') }).lean(),
//     // expenses paid from an advance are excluded: that cash already left
//     M.Expense.find({ status: { $ne: 'rejected' }, advance_id: null, ...range('date') })
//       .populate('expense_type_id', 'name')
//       .lean(),
//     M.Voucher.find({ status: 'verified', ...range('date') }).populate('expense_type_id', 'name').lean(),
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
//       name: v.party_name || (v.direction === 'in' ? v.from_account : v.direction === 'out' ? v.to_account : ''),
//       description: join(`${v.from_account} -> ${v.to_account}`, v.expense_type_id?.name, v.place),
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
//     // approved cash payment vouchers count under their expense head too
//     {
//       $unionWith: {
//         coll: M.Voucher.collection.name,
//         pipeline: [{
//           $match: {
//             type: 'cash', direction: 'out', status: 'verified', expense_type_id: { $ne: null }, ...dateRange(query),
//           },
//         }],
//       },
//     },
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

// // ---------- Excel exports ----------
// // With no filters, every record is exported (no 1000-row limit).
// const xlDate = (d) => (d
//   ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }).replace(/\//g, '-')
//   : '');

// // columns: [header, (row) => value, width]
// const sheet = (workbook, name, columns, rows) => {
//   const ws = XLSX.utils.aoa_to_sheet([
//     columns.map((c) => c[0]),
//     ...rows.map((r) => columns.map((c) => c[1](r) ?? '')),
//   ]);
//   ws['!cols'] = columns.map((c) => ({ wch: c[2] || 15 }));
//   XLSX.utils.book_append_sheet(workbook, ws, name);
// };

// const expenseColumns = [
//   ['Expense No', (e) => e.expense_no, 18],
//   ['Date', (e) => xlDate(e.date), 12],
//   ['Expense Type', (e) => e.expense_type_id?.name, 20],
//   ['Reason', (e) => e.reason, 40],
//   ['Amount', (e) => e.amount],
//   ['Status', (e) => e.status, 12],
// ];

// const only = (value, allowed, key) => (allowed.includes(value) ? { [key]: value } : {});

// const exporters = {
//   'salary-entries': async (wb, q) => {
//     const rows = await M.SalaryEntry.find({
//       ...(q.month ? { month: String(q.month) } : {}),
//       ...(q.status === 'pending'
//         ? { status: { $in: ['pending', null] } }
//         : only(q.status, ['verified', 'rejected'], 'status')),
//     })
//       .sort({ month: -1, paid_date: -1 }).lean();
//     sheet(wb, 'Salary Entries', [
//       ['Staff', (r) => r.staff_name, 25],
//       ['Month', (r) => r.month, 10],
//       ['Basic', (r) => r.basic],
//       ['Allowance', (r) => r.allowances],
//       ['Allowance Reason', (r) => r.allowance_reason, 30],
//       ['Deduction', (r) => r.deductions],
//       ['Deduction Reason', (r) => r.deduction_reason, 30],
//       ['Net Paid', (r) => r.net],
//       ['Mode', (r) => r.mode, 10],
//       ['Paid On', (r) => xlDate(r.paid_date), 12],
//       ['Status', (r) => r.status, 12],
//     ], rows);
//   },

//   expenses: async (wb, q) => {
//     const status = only(q.status, ['pending', 'verified', 'rejected'], 'status');
//     const rows = await M.Expense.find({ ...status, ...dateRange(q) })
//       .populate('expense_type_id', 'name').sort({ date: -1 }).lean();
//     sheet(wb, 'Expenses', expenseColumns, rows);
//   },

//   'expense-summary': async (wb, q) => {
//     const rows = await getExpenseSummary(q);
//     sheet(wb, 'Expense Summary', [
//       [q.period === 'week' ? 'Week Starting' : 'Month Starting', (r) => xlDate(r.period_start), 16],
//       ['Expense Type', (r) => r.expense_type, 25],
//       ['No. of Expenses', (r) => r.count],
//       ['Total', (r) => r.total],
//     ], rows);
//   },

//   ledger: async (wb, q) => {
//     const period = q.date || (q.fromDate && q.toDate)
//       ? q
//       : { fromDate: '1970-01-01', toDate: '2999-12-31' };
//     const d = await getLedger(period);
//     const rows = [
//       { description: 'Opening Balance', money_in: d.opening_balance },
//       ...d.entries,
//       { description: 'Total (without opening balance)', money_in: d.total_in, money_out: d.total_out },
//       { description: 'Closing Balance', money_in: d.closing_balance },
//     ];
//     sheet(wb, 'Day Book', [
//       ['Date', (r) => xlDate(r.date), 12],
//       ['Receipt/VC No', (r) => r.ref_no, 20],
//       ['Voucher Type', (r) => r.source?.replace(/_/g, ' '), 16],
//       ['Account Head', (r) => r.name, 25],
//       ['Narration', (r) => r.description, 50],
//       ['Debit', (r) => r.money_in],
//       ['Credit', (r) => r.money_out],
//       ['Contra Transfer', (r) => r.transfer || ''],
//     ], rows);
//   },

//   advances: async (wb, q) => {
//     const advances = await M.Advance.find(only(q.status, ['open', 'closed'], 'status'))
//       .sort({ date: -1 }).lean();
//     sheet(wb, 'Advances', [
//       ['Advance No', (a) => a.advance_no, 18],
//       ['Date', (a) => xlDate(a.date), 12],
//       ['Given To', (a) => a.given_to, 25],
//       ['Purpose', (a) => a.purpose, 35],
//       ['Advance', (a) => a.amount],
//       ['Spent', (a) => a.adjusted_amount],
//       ['Returned', (a) => a.returned_amount],
//       ['Returned On', (a) => xlDate(a.returned_at), 14],
//       ['Left', (a) => round2(a.amount - a.adjusted_amount - a.returned_amount)],
//       ['Status', (a) => a.status, 10],
//     ], advances);

//     // second sheet: where each advance was spent
//     const byId = new Map(advances.map((a) => [String(a._id), a]));
//     const spending = await M.Expense.find({ advance_id: { $in: advances.map((a) => a._id) } })
//       .populate('expense_type_id', 'name').sort({ date: -1 }).lean();
//     sheet(wb, 'Advance Spending', [
//       ['Advance No', (e) => byId.get(String(e.advance_id))?.advance_no, 18],
//       ['Given To', (e) => byId.get(String(e.advance_id))?.given_to, 25],
//       ...expenseColumns,
//     ], spending);
//   },

//   vouchers: async (wb, q) => {
//     const rows = await M.Voucher.find({
//       ...only(q.type, ['contra', 'cash'], 'type'),
//       ...only(q.status, ['pending', 'verified', 'rejected'], 'status'),
//       ...dateRange(q),
//     }).sort({ date: -1 }).lean();
//     sheet(wb, 'Cash Vouchers', [
//       ['Voucher No', (v) => v.voucher_no, 18],
//       ['Date', (v) => xlDate(v.date), 12],
//       ['Type', (v) => v.type, 10],
//       ['Direction', (v) => v.direction, 10],
//       ['From', (v) => v.from_account, 25],
//       ['To', (v) => v.to_account, 25],
//       ['Narration', (v) => v.narration, 40],
//       ['Amount', (v) => v.amount],
//       ['Status', (v) => v.status, 12],
//     ], rows);
//   },
// };

// const exportExcel = async (report, query = {}) => {
//   const workbook = XLSX.utils.book_new();
//   await exporters[report](workbook, query);
//   return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
// };

// module.exports = {
//   exportExcel,
//   fail,
//   assertId,
//   toAmount,
//   nextNumber,
//   dateRange,
//   createSalaryEntry,
//   createExpense,
//   createVoucher,
//   getVoucher,
//   updateVoucher,
//   verifyVoucher,
//   verifySalaryEntry,
//   voucherPdf,
//   amountInWords,
//   returnAdvance,
//   verify,
//   getLedger,
//   getExpenseSummary,
//   expensePdf,
// };

const XLSX = require('xlsx');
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

  const data = {
    salary_master_id: master._id,
    staff_name: master.staff_name,
    month: body.month,
    basic,
    allowances,
    deductions,
    allowance_reason: body.allowance_reason,
    deduction_reason: body.deduction_reason,
    net,
    paid_date: body.paid_date || new Date(),
    mode: body.mode || 'bank',
    created_by: userId,
  };

  // A rejected entry can be paid again: it goes back to pending for a new check
  if (body.month) {
    const rejected = await M.SalaryEntry.findOneAndUpdate(
      { salary_master_id: master._id, month: String(body.month), status: 'rejected' },
      { ...data, status: 'pending', verified_by: null, verified_at: null, verify_remark: '' },
      { returnDocument: 'after', runValidators: true }
    );
    if (rejected) return rejected;
  }

  // unique index blocks paying the same month twice (returns 409)
  return M.SalaryEntry.create(data);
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

// ---------- Verification (expenses, vouchers and salary entries) ----------
const verify = async (Model, id, { status, remark }, userId) => {
  assertId(id);
  if (!['verified', 'rejected'].includes(status)) throw fail(400, 'status must be verified or rejected');
  const row = await Model.findOneAndUpdate(
    { _id: id, status: { $in: ['pending', null] } },   // null = old rows saved before the status field existed
    { status, verify_remark: remark, verified_by: userId, verified_at: new Date() },
    { returnDocument: 'after' }
  );
  if (!row) throw fail(409, 'Record not found or already checked');
  if (status === 'rejected' && row.advance_id) await releaseAdvance(row.advance_id, row.amount);
  return row;
};

const clean = (value) => String(value ?? '').trim();

// Validates a voucher body and returns the fields to save (used by create and edit).
const voucherData = async (body) => {
  if (!['contra', 'cash'].includes(body.type)) throw fail(400, 'type must be contra or cash');
  const data = {
    type: body.type,
    direction: null,
    from_account: clean(body.from_account),
    to_account: clean(body.to_account),
    party_name: '',
    place: '',
    expense_type_id: null,
    amount: toAmount(body.amount),
  };
  if (body.date) {
    data.date = new Date(body.date);
    if (Number.isNaN(data.date.getTime())) throw fail(400, 'date is not valid');
  }

  if (body.type === 'contra') {
    if (!data.from_account || !data.to_account) throw fail(400, 'from_account and to_account are required');
    if (data.from_account.toLowerCase() === data.to_account.toLowerCase()) {
      throw fail(400, 'from_account and to_account must be different');
    }
    return data;
  }

  if (!['in', 'out'].includes(body.direction)) throw fail(400, 'Cash voucher needs direction: in or out');
  const isIn = body.direction === 'in';
  data.direction = body.direction;
  data.party_name = clean(body.party_name) || (isIn ? data.from_account : data.to_account);
  data.place = clean(body.place);
  if (!data.party_name) throw fail(400, `party_name (${isIn ? 'received from' : 'paid to'}) is required`);
  if (!data.place) throw fail(400, 'place is required');
  data.from_account = isIn ? data.party_name : data.from_account || 'Cash';
  data.to_account = isIn ? data.to_account || 'Cash' : data.party_name;

  if (!isIn) {
    if (!body.expense_type_id) throw fail(400, 'expense_type_id (expense head) is required');
    assertId(body.expense_type_id);
    const type = await M.ExpenseMaster.findOne({ _id: body.expense_type_id, status: 'active' });
    if (!type) throw fail(404, 'Active expense type not found');
    data.expense_type_id = type._id;
  }
  return data;
};

const createVoucher = async (body, userId) => {
  const data = await voucherData(body);
  // number is taken only after validation, so bad requests do not leave gaps
  data.voucher_no = await nextNumber(data.type === 'contra' ? 'CON' : 'CSH');
  return M.Voucher.create({ ...data, created_by: userId });
};

const getVoucher = async (id) => {
  assertId(id);
  const row = await M.Voucher.findById(id)
    .populate('expense_type_id', 'name')
    .populate('created_by', 'name')
    .populate('verified_by', 'name');
  if (!row) throw fail(404, 'Voucher not found');
  return row;
};

// Pending or rejected vouchers can be corrected; they go back to pending. Verified ones are locked.
const updateVoucher = async (id, body, user) => {
  assertId(id);
  const current = await M.Voucher.findById(id).lean();
  if (!current) throw fail(404, 'Voucher not found');
  if (current.status === 'verified') throw fail(409, 'A verified voucher cannot be changed');
  if (user.role !== 'super_admin' && String(current.created_by) !== user.id) {
    throw fail(403, 'Only the person who created this voucher can edit it');
  }
  // switching in <-> out swaps the sides, so the old account names must not carry over
  const swapped = body.direction && body.direction !== current.direction;
  const previous = swapped ? { ...current, from_account: '', to_account: '' } : current;
  const data = await voucherData({ ...previous, ...body, type: current.type });
  const row = await M.Voucher.findOneAndUpdate(
    { _id: id, status: { $ne: 'verified' } },
    { ...data, status: 'pending', verified_by: null, verified_at: null, verify_remark: '' },
    { returnDocument: 'after', runValidators: true }
  );
  if (!row) throw fail(409, 'A verified voucher cannot be changed');
  return row;
};

// Maker-checker: the creator cannot approve or reject their own voucher (Super Admin can).
const verifyVoucher = async (id, body, user) => {
  assertId(id);
  const current = await M.Voucher.findById(id).select('created_by').lean();
  if (!current) throw fail(404, 'Voucher not found');
  if (user.role !== 'super_admin' && String(current.created_by) === user.id) {
    throw fail(403, 'You cannot approve or reject a voucher you created');
  }
  if (body.status === 'rejected' && !clean(body.remark)) throw fail(400, 'remark is required to reject');
  return verify(M.Voucher, id, body, user.id);
};

// Maker-checker: the creator cannot approve or reject their own salary entry (Super Admin can).
const verifySalaryEntry = async (id, body, user) => {
  assertId(id);
  const current = await M.SalaryEntry.findById(id).select('created_by').lean();
  if (!current) throw fail(404, 'Salary entry not found');
  if (user.role !== 'super_admin' && String(current.created_by) === user.id) {
    throw fail(403, 'You cannot approve or reject a salary entry you created');
  }
  if (body.status === 'rejected' && !clean(body.remark)) throw fail(400, 'remark is required to reject');
  return verify(M.SalaryEntry, id, body, user.id);
};

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
  'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

// Indian numbering: crore, lakh, thousand, hundred
const words = (n) => {
  if (n < 20) return ONES[n];
  if (n < 100) return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
  const [size, label] = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]
    .find(([s]) => n >= s);
  return [words(Math.floor(n / size)), label, words(n % size)].filter(Boolean).join(' ');
};

const amountInWords = (amount) => {
  const total = Math.round(amount * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  return [
    'Rupees',
    words(rupees) || 'Zero',
    paise ? `and ${words(paise)} Paise` : '',
    'Only',
  ].filter(Boolean).join(' ');
};

const voucherPdf = async (id) => {
  const v = await getVoucher(id);
  const title = v.type === 'contra' ? 'CONTRA VOUCHER'
    : v.direction === 'in' ? 'CASH RECEIPT VOUCHER' : 'CASH PAYMENT VOUCHER';

  const lines = [
    ['Voucher No.', v.voucher_no],
    ['Date', v.date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })],
  ];
  if (v.type === 'contra') {
    lines.push(['From Account', v.from_account], ['To Account', v.to_account]);
  } else {
    lines.push(
      [v.direction === 'in' ? 'Received From' : 'Paid To',
        v.party_name || (v.direction === 'in' ? v.from_account : v.to_account)],
      ['Place', v.place || '-']
    );
    if (v.direction === 'out') lines.push(['Expense Head', v.expense_type_id?.name || '-']);
  }
  lines.push(
    ['Amount', `Rs. ${v.amount.toFixed(2)}`],
    ['In Words', amountInWords(v.amount)],
    ['Status', v.status.toUpperCase()],
    ['Prepared By', v.created_by?.name || '-']
  );
  if (v.status !== 'pending') {
    lines.push([v.status === 'verified' ? 'Approved By' : 'Rejected By', v.verified_by?.name || '-']);
    if (v.verify_remark) lines.push(['Remark', v.verify_remark]);
  }

  const doc = new PDFDocument({ size: 'A5', margin: 36 });
  doc.font('Helvetica-Bold').fontSize(11)
    .text('SAHYADRI COLLEGE OF FIRE ENGINEERING AND SAFETY MANAGEMENT', { align: 'center' });
  doc.moveDown(0.5).text(title, { align: 'center' }).moveDown();
  doc.fontSize(10);
  lines.forEach(([label, value]) => {
    doc.font('Helvetica-Bold').text(`${label}: `, { continued: true })
      .font('Helvetica').text(String(value)).moveDown(0.3);
  });
  doc.moveDown(3);
  const y = doc.y;
  const width = doc.page.width - 72;
  doc.text(v.type === 'contra' ? 'Prepared By' : "Receiver's Signature", 36, y);
  doc.text('Authorized Signature', 36, y, { width, align: 'right' });
  doc.end();
  return doc;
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
    M.SalaryEntry.find({ status: { $ne: 'rejected' }, ...range('paid_date') }).lean(),
    // expenses paid from an advance are excluded: that cash already left
    M.Expense.find({ status: { $ne: 'rejected' }, advance_id: null, ...range('date') })
      .populate('expense_type_id', 'name')
      .lean(),
    M.Voucher.find({ status: 'verified', ...range('date') }).populate('expense_type_id', 'name').lean(),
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
      name: v.party_name || (v.direction === 'in' ? v.from_account : v.direction === 'out' ? v.to_account : ''),
      description: join(`${v.from_account} -> ${v.to_account}`, v.expense_type_id?.name, v.place),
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
    // approved cash payment vouchers count under their expense head too
    {
      $unionWith: {
        coll: M.Voucher.collection.name,
        pipeline: [{
          $match: {
            type: 'cash', direction: 'out', status: 'verified', expense_type_id: { $ne: null }, ...dateRange(query),
          },
        }],
      },
    },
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

// ---------- Excel exports ----------
// With no filters, every record is exported (no 1000-row limit).
const xlDate = (d) => (d
  ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }).replace(/\//g, '-')
  : '');

// columns: [header, (row) => value, width]
const sheet = (workbook, name, columns, rows) => {
  const ws = XLSX.utils.aoa_to_sheet([
    columns.map((c) => c[0]),
    ...rows.map((r) => columns.map((c) => c[1](r) ?? '')),
  ]);
  ws['!cols'] = columns.map((c) => ({ wch: c[2] || 15 }));
  XLSX.utils.book_append_sheet(workbook, ws, name);
};

const expenseColumns = [
  ['Expense No', (e) => e.expense_no, 18],
  ['Date', (e) => xlDate(e.date), 12],
  ['Expense Type', (e) => e.expense_type_id?.name, 20],
  ['Reason', (e) => e.reason, 40],
  ['Amount', (e) => e.amount],
  ['Status', (e) => e.status, 12],
];

const only = (value, allowed, key) => (allowed.includes(value) ? { [key]: value } : {});

const exporters = {
  'salary-entries': async (wb, q) => {
    const rows = await M.SalaryEntry.find({
      ...(q.month ? { month: String(q.month) } : {}),
      ...(q.status === 'pending'
        ? { status: { $in: ['pending', null] } }
        : only(q.status, ['verified', 'rejected'], 'status')),
    })
      .sort({ month: -1, paid_date: -1 }).lean();
    sheet(wb, 'Salary Entries', [
      ['Staff', (r) => r.staff_name, 25],
      ['Month', (r) => r.month, 10],
      ['Basic', (r) => r.basic],
      ['Allowance', (r) => r.allowances],
      ['Allowance Reason', (r) => r.allowance_reason, 30],
      ['Deduction', (r) => r.deductions],
      ['Deduction Reason', (r) => r.deduction_reason, 30],
      ['Net Paid', (r) => r.net],
      ['Mode', (r) => r.mode, 10],
      ['Paid On', (r) => xlDate(r.paid_date), 12],
      ['Status', (r) => r.status, 12],
    ], rows);
  },

  expenses: async (wb, q) => {
    const status = only(q.status, ['pending', 'verified', 'rejected'], 'status');
    const rows = await M.Expense.find({ ...status, ...dateRange(q) })
      .populate('expense_type_id', 'name').sort({ date: -1 }).lean();
    sheet(wb, 'Expenses', expenseColumns, rows);
  },

  'expense-summary': async (wb, q) => {
    const rows = await getExpenseSummary(q);
    sheet(wb, 'Expense Summary', [
      [q.period === 'week' ? 'Week Starting' : 'Month Starting', (r) => xlDate(r.period_start), 16],
      ['Expense Type', (r) => r.expense_type, 25],
      ['No. of Expenses', (r) => r.count],
      ['Total', (r) => r.total],
    ], rows);
  },

  ledger: async (wb, q) => {
    const period = q.date || (q.fromDate && q.toDate)
      ? q
      : { fromDate: '1970-01-01', toDate: '2999-12-31' };
    const d = await getLedger(period);
    const rows = [
      { description: 'Opening Balance', money_in: d.opening_balance },
      ...d.entries,
      { description: 'Total (without opening balance)', money_in: d.total_in, money_out: d.total_out },
      { description: 'Closing Balance', money_in: d.closing_balance },
    ];
    sheet(wb, 'Day Book', [
      ['Date', (r) => xlDate(r.date), 12],
      ['Receipt/VC No', (r) => r.ref_no, 20],
      ['Voucher Type', (r) => r.source?.replace(/_/g, ' '), 16],
      ['Account Head', (r) => r.name, 25],
      ['Narration', (r) => r.description, 50],
      ['Debit', (r) => r.money_in],
      ['Credit', (r) => r.money_out],
      ['Contra Transfer', (r) => r.transfer || ''],
    ], rows);
  },

  advances: async (wb, q) => {
    const advances = await M.Advance.find(only(q.status, ['open', 'closed'], 'status'))
      .sort({ date: -1 }).lean();
    sheet(wb, 'Advances', [
      ['Advance No', (a) => a.advance_no, 18],
      ['Date', (a) => xlDate(a.date), 12],
      ['Given To', (a) => a.given_to, 25],
      ['Purpose', (a) => a.purpose, 35],
      ['Advance', (a) => a.amount],
      ['Spent', (a) => a.adjusted_amount],
      ['Returned', (a) => a.returned_amount],
      ['Returned On', (a) => xlDate(a.returned_at), 14],
      ['Left', (a) => round2(a.amount - a.adjusted_amount - a.returned_amount)],
      ['Status', (a) => a.status, 10],
    ], advances);

    // second sheet: where each advance was spent
    const byId = new Map(advances.map((a) => [String(a._id), a]));
    const spending = await M.Expense.find({ advance_id: { $in: advances.map((a) => a._id) } })
      .populate('expense_type_id', 'name').sort({ date: -1 }).lean();
    sheet(wb, 'Advance Spending', [
      ['Advance No', (e) => byId.get(String(e.advance_id))?.advance_no, 18],
      ['Given To', (e) => byId.get(String(e.advance_id))?.given_to, 25],
      ...expenseColumns,
    ], spending);
  },

  vouchers: async (wb, q) => {
    const rows = await M.Voucher.find({
      ...only(q.type, ['contra', 'cash'], 'type'),
      ...only(q.status, ['pending', 'verified', 'rejected'], 'status'),
      ...dateRange(q),
    }).sort({ date: -1 }).lean();
    sheet(wb, 'Cash Vouchers', [
      ['Voucher No', (v) => v.voucher_no, 18],
      ['Date', (v) => xlDate(v.date), 12],
      ['Type', (v) => v.type, 10],
      ['Direction', (v) => v.direction, 10],
      ['From', (v) => v.from_account, 25],
      ['To', (v) => v.to_account, 25],
      ['Narration', (v) => v.narration, 40],
      ['Amount', (v) => v.amount],
      ['Status', (v) => v.status, 12],
    ], rows);
  },
};

// Workbook of one account report (also used by the combined Reports export)
const buildWorkbook = async (report, query = {}) => {
  const workbook = XLSX.utils.book_new();
  await exporters[report](workbook, query);
  return workbook;
};

const exportExcel = async (report, query = {}) => {
  const workbook = await buildWorkbook(report, query);
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
};

module.exports = {
  buildWorkbook,
  exportExcel,
  fail,
  assertId,
  toAmount,
  nextNumber,
  dateRange,
  createSalaryEntry,
  createExpense,
  createVoucher,
  getVoucher,
  updateVoucher,
  verifyVoucher,
  verifySalaryEntry,
  voucherPdf,
  amountInWords,
  returnAdvance,
  verify,
  getLedger,
  getExpenseSummary,
  expensePdf,
};