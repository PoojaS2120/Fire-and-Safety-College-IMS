// Mounted at /api/v1/accounts. Express 5 forwards async errors to the error handler.
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const { verifyToken } = require('../../../middlewares/auth');
const { authorizeOrPermission } = require('../../../middlewares/authorize');
const M = require('../models/accountModels');
const User = require('../../auth/models/User');
require('../../rbac/models/Role');
const Payment = require('../../fees/models/Payment');
const service = require('../services/accountService');
const { expenseUpload, DIR } = require('../middleware/expenseUpload');

const allow = (action, ...roles) =>
  authorizeOrPermission(`accounts.create_account.${action}`, 'super_admin', ...roles);
const view = allow('view', 'office_staff');
const create = allow('create', 'office_staff');
const update = allow('update', 'office_staff');
const verify = allow('verify'); // super_admin or users given the VERIFY permission

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const pick = (body = {}, keys) =>
  Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const statusFilter = (q) =>
  ['pending', 'verified', 'rejected', 'open', 'closed', 'active', 'inactive'].includes(q.status)
    ? { status: q.status }
    : {};

router.use(verifyToken);

// ---------- Fees (read only) ----------
router.get('/fees', view, async (req, res) => {
  ok(res, await Payment.find({ status: 'active', ...service.dateRange(req.query, 'payment_date') })
    .populate('student_id', 'student_id full_name')
    .sort({ payment_date: -1 })
    .limit(1000));
});

// ---------- Ledger ----------
router.get('/ledger', view, async (req, res) => ok(res, await service.getLedger(req.query)));
router.post('/ledger', create, async (req, res) => {
  const data = pick(req.body, ['date', 'account_name', 'direction', 'amount', 'narration']);
  data.amount = service.toAmount(data.amount);
  ok(res, await M.LedgerEntry.create({ ...data, created_by: req.user.id }), 201);
});

// ---------- Masters ----------
// ---------- Staff list (all active users except students) ----------
router.get('/staff', view, async (req, res) => {
  const [users, linked] = await Promise.all([
    User.find({ is_active: true }).select('name email phone role').populate('role', 'name').sort({ name: 1 }).lean(),
    M.SalaryMaster.distinct('user_id'),
  ]);
  const taken = new Set(linked.map(String));
  ok(res, users
    .filter((u) => u.role && u.role.name !== 'student')
    .map((u) => ({
      user_id: u._id,
      staff_name: u.name,
      role: u.role.name,
      email: u.email,
      phone: u.phone,
      has_salary_master: taken.has(String(u._id)),
    })));
});

// Fills staff_name from the selected account.
const fillStaff = async (data, body = {}) => {
  if (!body.user_id) return data;
  const user = mongoose.isValidObjectId(body.user_id)
    ? await User.findOne({ _id: body.user_id, is_active: true }).populate('role', 'name')
    : null;
  if (!user || user.role?.name === 'student') {
    throw Object.assign(new Error('Staff not found'), { statusCode: 404 });
  }
  return { ...data, user_id: user._id, staff_name: user.name };
};

const master = (url, Model, fields, prepare = (data) => data) => {
  router.get(url, view, async (req, res) => ok(res, await Model.find(statusFilter(req.query)).sort({ createdAt: -1 })));
  router.post(url, create, async (req, res) =>
    ok(res, await Model.create({ ...(await prepare(pick(req.body, fields), req.body)), created_by: req.user.id }), 201)
  );
  router.put(`${url}/:id`, update, async (req, res) => {
    service.assertId(req.params.id);
    const row = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!row) throw service.fail(404, 'Record not found');
    ok(res, row);
  });
};
master('/salary-masters', M.SalaryMaster, ['staff_name', 'designation', 'basic', 'allowances', 'deductions', 'status'], fillStaff);
master('/expense-types', M.ExpenseMaster, ['name', 'status']);

// ---------- Salary entries ----------
router.get('/salary-entries', view, async (req, res) =>
  ok(res, await M.SalaryEntry.find(req.query.month ? { month: String(req.query.month) } : {}).sort({ month: -1 }))
);
router.post('/salary-entries', create, async (req, res) =>
  ok(res, await service.createSalaryEntry(req.body || {}, req.user.id), 201)
);

// ---------- Advance cash ----------
router.get('/advances', view, async (req, res) => {
  const rows = await M.Advance.find(statusFilter(req.query)).sort({ date: -1 }).lean();
  ok(res, rows.map((a) => ({
    ...a,
    balance: Math.round((a.amount - a.adjusted_amount - a.returned_amount) * 100) / 100,
  })));
});
router.post('/advances', create, async (req, res) => {
  const data = pick(req.body, ['given_to', 'purpose', 'date']);
  data.amount = service.toAmount(req.body?.amount);
  data.advance_no = await service.nextNumber('ADV');
  ok(res, await M.Advance.create({ ...data, created_by: req.user.id }), 201);
});
router.get('/advances/:id/expenses', view, async (req, res) => {
  service.assertId(req.params.id);
  ok(res, await M.Expense.find({ advance_id: req.params.id }).populate('expense_type_id', 'name'));
});
router.post('/advances/:id/return', update, async (req, res) =>
  ok(res, await service.returnAdvance(req.params.id))
);

// ---------- Expenses ----------
router.get('/expenses', view, async (req, res) =>
  ok(res, await M.Expense.find({ ...statusFilter(req.query), ...service.dateRange(req.query) })
    .populate('expense_type_id', 'name')
    .sort({ date: -1 })
    .limit(1000))
);
router.post('/expenses', create, async (req, res) =>
  ok(res, await service.createExpense(req.body || {}, req.user.id), 201)
);
router.get('/expense-summary', view, async (req, res) => ok(res, await service.getExpenseSummary(req.query)));
router.get('/expenses/:id/print', view, async (req, res) => {
  const pdf = await service.expensePdf(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename=expense.pdf');
  pdf.pipe(res);
});

// ---------- Supporting documents ----------
const findExpense = async (req, res, next) => {
  service.assertId(req.params.id);
  req.expense = await M.Expense.findById(req.params.id);
  if (!req.expense) throw service.fail(404, 'Expense not found');
  next();
};
router.post('/expenses/:id/documents', create, findExpense, expenseUpload, async (req, res) => {
  req.expense.documents.push(...req.documents);
  await req.expense.save();
  ok(res, req.expense.documents, 201);
});
router.get('/expenses/:id/documents', view, findExpense, (req, res) => ok(res, req.expense.documents));
// ?download=true saves the file, otherwise it opens in the browser
router.get('/expenses/:id/documents/:docId', view, findExpense, (req, res, next) => {
  const doc = req.expense.documents.id(req.params.docId);
  if (!doc) throw service.fail(404, 'Document not found');
  const file = path.join(DIR, path.basename(doc.stored_name));
  if (!fs.existsSync(file)) throw service.fail(404, 'File is missing on the server');
  res.setHeader('Content-Type', doc.mime_type);
  const how = req.query.download === 'true' ? 'attachment' : 'inline';
  res.setHeader('Content-Disposition', `${how}; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`);
  fs.createReadStream(file).on('error', next).pipe(res);
});

// ---------- Contra and cash vouchers ----------
router.get('/vouchers', view, async (req, res) => {
  const type = ['contra', 'cash'].includes(req.query.type) ? { type: req.query.type } : {};
  ok(res, await M.Voucher.find({ ...type, ...statusFilter(req.query), ...service.dateRange(req.query) })
    .sort({ date: -1 })
    .limit(1000));
});
router.post('/vouchers', create, async (req, res) =>
  ok(res, await service.createVoucher(req.body || {}, req.user.id), 201)
);

// ---------- Verification tab ----------
router.get('/verification', view, async (req, res) => {
  const [expenses, vouchers] = await Promise.all([
    M.Expense.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
    M.Voucher.find({ status: 'pending' }).sort({ date: 1 }),
  ]);
  ok(res, { expenses, vouchers });
});
router.put('/expenses/:id/verify', verify, async (req, res) =>
  ok(res, await service.verify(M.Expense, req.params.id, req.body || {}, req.user.id))
);
router.put('/vouchers/:id/verify', verify, async (req, res) =>
  ok(res, await service.verify(M.Voucher, req.params.id, req.body || {}, req.user.id))
);

module.exports = router;