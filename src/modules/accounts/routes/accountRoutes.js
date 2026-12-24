// // // Mounted at /api/v1/accounts. Express 5 forwards async errors to the error handler.
// // const express = require('express');
// // const mongoose = require('mongoose');
// // const fs = require('fs');
// // const path = require('path');
// // const router = express.Router();

// // const { verifyToken } = require('../../../middlewares/auth');
// // const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');
// // const M = require('../models/accountModels');
// // const User = require('../../auth/models/User');
// // require('../../rbac/models/Role');
// // const Payment = require('../../fees/models/Payment');
// // const service = require('../services/accountService');
// // const { expenseUpload, DIR } = require('../middleware/expenseUpload');

// // // ---------- Permissions: one per button, grouped by page -> accounts.<page>.<action> ----------
// // // The codes are defined in config/permissionCatalog.js. Super Admin always passes; every other
// // // user needs the permission ticked for them on their permissions page.

// // // Runs one check and reports allowed / denied, however the check says "denied"
// // // (next(err), a response, a throw or a rejected promise).
// // const attempt = (check, req) =>
// //   new Promise((resolve) => {
// //     const deny = (err) => resolve({ ok: false, err });
// //     const res = new Proxy(function () {}, { get: () => res, apply: () => { deny(); return res; } });
// //     try {
// //       const out = check(req, res, (err) => (err ? deny(err) : resolve({ ok: true })));
// //       if (out && typeof out.catch === 'function') out.catch(deny);
// //     } catch (err) {
// //       deny(err);
// //     }
// //   });

// // // Passes when ANY of the checks passes.
// // const anyOf = (checks) => async (req, res, next) => {
// //   let lastErr;
// //   for (const check of checks) {
// //     const result = await attempt(check, req);
// //     if (result.ok) return next();
// //     lastErr = result.err || lastErr;
// //   }
// //   return next(lastErr || Object.assign(new Error('You do not have permission to perform this action'), { statusCode: 403 }));
// // };

// // // allow('expenses.view')                               -> needs that permission
// // // allow('salary_master.view', 'salary_entries.create') -> needs ANY one of these
// // const allow = (...codes) => {
// //   const checks = codes.map((c) => authorizeOrPermission(`accounts.${c}`, 'super_admin'));
// //   const guard = checks.length === 1 ? checks[0] : anyOf(checks);
// //   guard.permissions = codes.map((c) => `accounts.${c}`);
// //   return guard;
// // };

// // // One endpoint, two buttons: the permission is picked from the request body.
// // const choose = (test, whenTrue, whenFalse) => {
// //   const guard = (req, res, next) => (test(req.body || {}) ? whenTrue : whenFalse)(req, res, next);
// //   guard.permissions = [...whenTrue.permissions, ...whenFalse.permissions];
// //   return guard;
// // };
// // // POST /expenses: with an advance_id it is "Record spending" (Cash Advances), otherwise "Add expense".
// // const createExpenseGuard = choose((b) => b.advance_id, allow('cash_advances.record_spending'), allow('expenses.create'));
// // // PUT .../verify: status "rejected" is the Reject button, anything else is Verify.
// // const expenseDecision = choose((b) => b.status === 'rejected', allow('expenses.reject'), allow('expenses.verify'));
// // const voucherDecision = choose((b) => b.status === 'rejected', allow('cash_vouchers.reject'), allow('cash_vouchers.verify'));

// // const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
// // const pick = (body = {}, keys) =>
// //   Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
// // const statusFilter = (q) =>
// //   ['pending', 'verified', 'rejected', 'open', 'closed', 'active', 'inactive'].includes(q.status)
// //     ? { status: q.status }
// //     : {};

// // router.use(verifyToken);

// // // ---------- Fees (read only) ----------
// // router.get('/fees', allow('account_ledger.view'), async (req, res) => {
// //   ok(res, await Payment.find({ status: 'active', ...service.dateRange(req.query, 'payment_date') })
// //     .populate('student_id', 'student_id full_name')
// //     .sort({ payment_date: -1 })
// //     .limit(1000));
// // });

// // // ---------- Ledger ----------
// // // (POST /ledger has no button yet, so it is Super Admin only)
// // router.get('/ledger', allow('account_ledger.view'), async (req, res) => ok(res, await service.getLedger(req.query)));
// // router.post('/ledger', authorize('super_admin'), async (req, res) => {
// //   const data = pick(req.body, ['date', 'account_name', 'direction', 'amount', 'narration']);
// //   data.amount = service.toAmount(data.amount);
// //   ok(res, await M.LedgerEntry.create({ ...data, created_by: req.user.id }), 201);
// // });

// // // ---------- Masters ----------
// // // ---------- Staff list (all active users except students) ----------
// // router.get('/staff', allow('salary_master.view'), async (req, res) => {
// //   const [users, linked] = await Promise.all([
// //     User.find({ is_active: true }).select('name email phone role').populate('role', 'name').sort({ name: 1 }).lean(),
// //     M.SalaryMaster.distinct('user_id'),
// //   ]);
// //   const taken = new Set(linked.map(String));
// //   ok(res, users
// //     .filter((u) => u.role && u.role.name !== 'student')
// //     .map((u) => ({
// //       user_id: u._id,
// //       staff_name: u.name,
// //       role: u.role.name,
// //       email: u.email,
// //       phone: u.phone,
// //       has_salary_master: taken.has(String(u._id)),
// //     })));
// // });

// // // Fills staff_name from the selected account.
// // const fillStaff = async (data, body = {}) => {
// //   if (!body.user_id) return data;
// //   const user = mongoose.isValidObjectId(body.user_id)
// //     ? await User.findOne({ _id: body.user_id, is_active: true }).populate('role', 'name')
// //     : null;
// //   if (!user || user.role?.name === 'student') {
// //     throw Object.assign(new Error('Staff not found'), { statusCode: 404 });
// //   }
// //   return { ...data, user_id: user._id, staff_name: user.name };
// // };

// // const master = (url, Model, fields, guards, prepare = (data) => data) => {
// //   router.get(url, guards.list, async (req, res) => ok(res, await Model.find(statusFilter(req.query)).sort({ createdAt: -1 })));
// //   router.post(url, guards.create, async (req, res) =>
// //     ok(res, await Model.create({ ...(await prepare(pick(req.body, fields), req.body)), created_by: req.user.id }), 201)
// //   );
// //   router.put(`${url}/:id`, guards.update, async (req, res) => {
// //     service.assertId(req.params.id);
// //     const row = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
// //       returnDocument: 'after',
// //       runValidators: true,
// //     });
// //     if (!row) throw service.fail(404, 'Record not found');
// //     ok(res, row);
// //   });
// // };
// // // The list is also read by the Salary Entries page (Add salary entry picks from it).
// // master('/salary-masters', M.SalaryMaster, ['staff_name', 'designation', 'basic', 'allowances', 'deductions', 'status'], {
// //   list: allow('salary_master.view', 'salary_entries.view', 'salary_entries.create'),
// //   create: allow('salary_master.create'),
// //   update: allow('salary_master.update'),
// // }, fillStaff);
// // // The list feeds the expense-type dropdown on Expenses and Cash Advances, so those pages can read it too.
// // // Editing a type has no button yet, so it is Super Admin only.
// // master('/expense-types', M.ExpenseMaster, ['name', 'status'], {
// //   list: allow('expense_master.view', 'expenses.view', 'expenses.create', 'cash_advances.view', 'cash_advances.record_spending'),
// //   create: allow('expense_master.create'),
// //   update: authorize('super_admin'),
// // });

// // // ---------- Salary entries ----------
// // router.get('/salary-entries', allow('salary_entries.view'), async (req, res) =>
// //   ok(res, await M.SalaryEntry.find(req.query.month ? { month: String(req.query.month) } : {}).sort({ month: -1 }))
// // );
// // router.post('/salary-entries', allow('salary_entries.create'), async (req, res) =>
// //   ok(res, await service.createSalaryEntry(req.body || {}, req.user.id), 201)
// // );

// // // ---------- Advance cash ----------
// // router.get('/advances', allow('cash_advances.view'), async (req, res) => {
// //   const rows = await M.Advance.find(statusFilter(req.query)).sort({ date: -1 }).lean();
// //   ok(res, rows.map((a) => ({
// //     ...a,
// //     balance: Math.round((a.amount - a.adjusted_amount - a.returned_amount) * 100) / 100,
// //   })));
// // });
// // router.post('/advances', allow('cash_advances.create'), async (req, res) => {
// //   const data = pick(req.body, ['given_to', 'purpose', 'date']);
// //   data.amount = service.toAmount(req.body?.amount);
// //   data.advance_no = await service.nextNumber('ADV');
// //   ok(res, await M.Advance.create({ ...data, created_by: req.user.id }), 201);
// // });
// // router.get('/advances/:id/expenses', allow('cash_advances.view'), async (req, res) => {
// //   service.assertId(req.params.id);
// //   ok(res, await M.Expense.find({ advance_id: req.params.id }).populate('expense_type_id', 'name'));
// // });
// // router.post('/advances/:id/return', allow('cash_advances.return_rest'), async (req, res) =>
// //   ok(res, await service.returnAdvance(req.params.id))
// // );

// // // ---------- Expenses ----------
// // router.get('/expenses', allow('expenses.view'), async (req, res) =>
// //   ok(res, await M.Expense.find({ ...statusFilter(req.query), ...service.dateRange(req.query) })
// //     .populate('expense_type_id', 'name')
// //     .sort({ date: -1 })
// //     .limit(1000))
// // );
// // router.post('/expenses', createExpenseGuard, async (req, res) =>
// //   ok(res, await service.createExpense(req.body || {}, req.user.id), 201)
// // );
// // router.get('/expense-summary', allow('expense_summary.view'), async (req, res) => ok(res, await service.getExpenseSummary(req.query)));
// // router.get('/expenses/:id/print', allow('expenses.print'), async (req, res) => {
// //   const pdf = await service.expensePdf(req.params.id);
// //   res.setHeader('Content-Type', 'application/pdf');
// //   res.setHeader('Content-Disposition', 'inline; filename=expense.pdf');
// //   pdf.pipe(res);
// // });

// // // ---------- Supporting documents ----------
// // const findExpense = async (req, res, next) => {
// //   service.assertId(req.params.id);
// //   req.expense = await M.Expense.findById(req.params.id);
// //   if (!req.expense) throw service.fail(404, 'Expense not found');
// //   next();
// // };
// // router.post('/expenses/:id/documents', allow('expenses.bills'), findExpense, expenseUpload, async (req, res) => {
// //   req.expense.documents.push(...req.documents);
// //   await req.expense.save();
// //   ok(res, req.expense.documents, 201);
// // });
// // router.get('/expenses/:id/documents', allow('expenses.bills'), findExpense, (req, res) => ok(res, req.expense.documents));
// // // ?download=true saves the file, otherwise it opens in the browser
// // router.get('/expenses/:id/documents/:docId', allow('expenses.bills'), findExpense, (req, res, next) => {
// //   const doc = req.expense.documents.id(req.params.docId);
// //   if (!doc) throw service.fail(404, 'Document not found');
// //   const file = path.join(DIR, path.basename(doc.stored_name));
// //   if (!fs.existsSync(file)) throw service.fail(404, 'File is missing on the server');
// //   res.setHeader('Content-Type', doc.mime_type);
// //   const how = req.query.download === 'true' ? 'attachment' : 'inline';
// //   res.setHeader('Content-Disposition', `${how}; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`);
// //   fs.createReadStream(file).on('error', next).pipe(res);
// // });

// // // ---------- Contra and cash vouchers ----------
// // router.get('/vouchers', allow('cash_vouchers.view'), async (req, res) => {
// //   const type = ['contra', 'cash'].includes(req.query.type) ? { type: req.query.type } : {};
// //   ok(res, await M.Voucher.find({ ...type, ...statusFilter(req.query), ...service.dateRange(req.query) })
// //     .sort({ date: -1 })
// //     .limit(1000));
// // });
// // router.post('/vouchers', allow('cash_vouchers.create'), async (req, res) =>
// //   ok(res, await service.createVoucher(req.body || {}, req.user.id), 201)
// // );

// // // ---------- Verification tab ----------
// // router.get('/verification', allow('expenses.verify', 'expenses.reject', 'cash_vouchers.verify', 'cash_vouchers.reject'), async (req, res) => {
// //   const [expenses, vouchers] = await Promise.all([
// //     M.Expense.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
// //     M.Voucher.find({ status: 'pending' }).sort({ date: 1 }),
// //   ]);
// //   ok(res, { expenses, vouchers });
// // });
// // router.put('/expenses/:id/verify', expenseDecision, async (req, res) =>
// //   ok(res, await service.verify(M.Expense, req.params.id, req.body || {}, req.user.id))
// // );
// // router.put('/vouchers/:id/verify', voucherDecision, async (req, res) =>
// //   ok(res, await service.verify(M.Voucher, req.params.id, req.body || {}, req.user.id))
// // );

// // module.exports = router;
// const express = require('express');
// const mongoose = require('mongoose');
// const fs = require('fs');
// const path = require('path');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');
// const M = require('../models/accountModels');
// const User = require('../../auth/models/User');
// require('../../rbac/models/Role');
// const Payment = require('../../fees/models/Payment');
// const service = require('../services/accountService');
// const { expenseUpload, DIR } = require('../middleware/expenseUpload');

// // ---------- Permissions: one per button, grouped by page -> accounts.<page>.<action> ----------
// // The codes are defined in config/permissionCatalog.js. Super Admin always passes; every other
// // user needs the permission ticked for them on their permissions page.

// // Runs one check and reports allowed / denied, however the check says "denied"
// // (next(err), a response, a throw or a rejected promise).
// const attempt = (check, req) =>
//   new Promise((resolve) => {
//     const deny = (err) => resolve({ ok: false, err });
//     const res = new Proxy(function () {}, { get: () => res, apply: () => { deny(); return res; } });
//     try {
//       const out = check(req, res, (err) => (err ? deny(err) : resolve({ ok: true })));
//       if (out && typeof out.catch === 'function') out.catch(deny);
//     } catch (err) {
//       deny(err);
//     }
//   });

// // Passes when ANY of the checks passes.
// const anyOf = (checks) => async (req, res, next) => {
//   let lastErr;
//   for (const check of checks) {
//     const result = await attempt(check, req);
//     if (result.ok) return next();
//     lastErr = result.err || lastErr;
//   }
//   return next(lastErr || Object.assign(new Error('You do not have permission to perform this action'), { statusCode: 403 }));
// };

// // allow('expenses.view')                               -> needs that permission
// // allow('salary_master.view', 'salary_entries.create') -> needs ANY one of these
// const allow = (...codes) => {
//   const checks = codes.map((c) => authorizeOrPermission(`accounts.${c}`, 'super_admin'));
//   const guard = checks.length === 1 ? checks[0] : anyOf(checks);
//   guard.permissions = codes.map((c) => `accounts.${c}`);
//   return guard;
// };

// // One endpoint, two buttons: the permission is picked from the request body.
// const choose = (test, whenTrue, whenFalse) => {
//   const guard = (req, res, next) => (test(req.body || {}) ? whenTrue : whenFalse)(req, res, next);
//   guard.permissions = [...whenTrue.permissions, ...whenFalse.permissions];
//   return guard;
// };
// // POST /expenses: with an advance_id it is "Record spending" (Cash Advances), otherwise "Add expense".
// const createExpenseGuard = choose((b) => b.advance_id, allow('cash_advances.record_spending'), allow('expenses.create'));
// // PUT .../verify: status "rejected" is the Reject button, anything else is Verify.
// const expenseDecision = choose((b) => b.status === 'rejected', allow('expenses.reject'), allow('expenses.verify'));
// const voucherDecision = choose((b) => b.status === 'rejected', allow('cash_vouchers.reject'), allow('cash_vouchers.verify'));

// const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
// const pick = (body = {}, keys) =>
//   Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
// const statusFilter = (q) =>
//   ['pending', 'verified', 'rejected', 'open', 'closed', 'active', 'inactive'].includes(q.status)
//     ? { status: q.status }
//     : {};

// router.use(verifyToken);

// // ---------- Fees (read only) ----------
// router.get('/fees', allow('account_ledger.view'), async (req, res) => {
//   ok(res, await Payment.find({ status: 'active', ...service.dateRange(req.query, 'payment_date') })
//     .populate('student_id', 'student_id full_name')
//     .sort({ payment_date: -1 })
//     .limit(1000));
// });

// // ---------- Ledger ----------
// // (POST /ledger has no button yet, so it is Super Admin only)
// router.get('/ledger', allow('account_ledger.view'), async (req, res) => ok(res, await service.getLedger(req.query)));
// router.post('/ledger', authorize('super_admin'), async (req, res) => {
//   const data = pick(req.body, ['date', 'account_name', 'direction', 'amount', 'narration']);
//   data.amount = service.toAmount(data.amount);
//   ok(res, await M.LedgerEntry.create({ ...data, created_by: req.user.id }), 201);
// });

// // ---------- Masters ----------
// // ---------- Staff list (all active users except students) ----------
// router.get('/staff', allow('salary_master.view'), async (req, res) => {
//   const [users, linked] = await Promise.all([
//     User.find({ is_active: true }).select('name email phone role').populate('role', 'name').sort({ name: 1 }).lean(),
//     M.SalaryMaster.distinct('user_id'),
//   ]);
//   const taken = new Set(linked.map(String));
//   ok(res, users
//     .filter((u) => u.role && u.role.name !== 'student')
//     .map((u) => ({
//       user_id: u._id,
//       staff_name: u.name,
//       role: u.role.name,
//       email: u.email,
//       phone: u.phone,
//       has_salary_master: taken.has(String(u._id)),
//     })));
// });

// // Fills staff_name from the selected account.
// const fillStaff = async (data, body = {}) => {
//   if (!body.user_id) return data;
//   const user = mongoose.isValidObjectId(body.user_id)
//     ? await User.findOne({ _id: body.user_id, is_active: true }).populate('role', 'name')
//     : null;
//   if (!user || user.role?.name === 'student') {
//     throw Object.assign(new Error('Staff not found'), { statusCode: 404 });
//   }
//   return { ...data, user_id: user._id, staff_name: user.name };
// };

// const master = (url, Model, fields, guards, prepare = (data) => data) => {
//   router.get(url, guards.list, async (req, res) => ok(res, await Model.find(statusFilter(req.query)).sort({ createdAt: -1 })));
//   router.post(url, guards.create, async (req, res) =>
//     ok(res, await Model.create({ ...(await prepare(pick(req.body, fields), req.body)), created_by: req.user.id }), 201)
//   );
//   router.put(`${url}/:id`, guards.update, async (req, res) => {
//     service.assertId(req.params.id);
//     const row = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
//       returnDocument: 'after',
//       runValidators: true,
//     });
//     if (!row) throw service.fail(404, 'Record not found');
//     ok(res, row);
//   });
// };
// // The list is also read by the Salary Entries page (Add salary entry picks from it).
// master('/salary-masters', M.SalaryMaster, ['staff_name', 'designation', 'basic', 'allowances', 'deductions', 'status'], {
//   list: allow('salary_master.view', 'salary_entries.view', 'salary_entries.create'),
//   create: allow('salary_master.create'),
//   update: allow('salary_master.update'),
// }, fillStaff);
// // The list feeds the expense-type dropdown on Expenses and Cash Advances, so those pages can read it too.
// // Editing a type has no button yet, so it is Super Admin only.
// master('/expense-types', M.ExpenseMaster, ['name', 'status'], {
//   list: allow('expense_master.view', 'expenses.view', 'expenses.create', 'cash_advances.view', 'cash_advances.record_spending', 'cash_vouchers.create'),
//   create: allow('expense_master.create'),
//   update: authorize('super_admin'),
// });

// // ---------- Salary entries ----------
// router.get('/salary-entries', allow('salary_entries.view'), async (req, res) =>
//   ok(res, await M.SalaryEntry.find(req.query.month ? { month: String(req.query.month) } : {}).sort({ month: -1 }))
// );
// router.post('/salary-entries', allow('salary_entries.create'), async (req, res) =>
//   ok(res, await service.createSalaryEntry(req.body || {}, req.user.id), 201)
// );

// // ---------- Advance cash ----------
// router.get('/advances', allow('cash_advances.view'), async (req, res) => {
//   const rows = await M.Advance.find(statusFilter(req.query)).sort({ date: -1 }).lean();
//   ok(res, rows.map((a) => ({
//     ...a,
//     spent: a.adjusted_amount,
//     balance: Math.round((a.amount - a.adjusted_amount - a.returned_amount) * 100) / 100,
//   })));
// });
// router.post('/advances', allow('cash_advances.create'), async (req, res) => {
//   const data = pick(req.body, ['given_to', 'purpose', 'date']);
//   data.amount = service.toAmount(req.body?.amount);
//   data.advance_no = await service.nextNumber('ADV');
//   ok(res, await M.Advance.create({ ...data, created_by: req.user.id }), 201);
// });
// router.get('/advances/:id/expenses', allow('cash_advances.view'), async (req, res) => {
//   service.assertId(req.params.id);
//   ok(res, await M.Expense.find({ advance_id: req.params.id }).populate('expense_type_id', 'name'));
// });
// router.post('/advances/:id/return', allow('cash_advances.return_rest'), async (req, res) =>
//   ok(res, await service.returnAdvance(req.params.id))
// );

// // ---------- Expenses ----------
// router.get('/expenses', allow('expenses.view'), async (req, res) =>
//   ok(res, await M.Expense.find({ ...statusFilter(req.query), ...service.dateRange(req.query) })
//     .populate('expense_type_id', 'name')
//     .sort({ date: -1 })
//     .limit(1000))
// );
// router.post('/expenses', createExpenseGuard, async (req, res) =>
//   ok(res, await service.createExpense(req.body || {}, req.user.id), 201)
// );
// router.get('/expense-summary', allow('expense_summary.view'), async (req, res) => ok(res, await service.getExpenseSummary(req.query)));
// router.get('/expenses/:id/print', allow('expenses.print'), async (req, res) => {
//   const pdf = await service.expensePdf(req.params.id);
//   res.setHeader('Content-Type', 'application/pdf');
//   res.setHeader('Content-Disposition', 'inline; filename=expense.pdf');
//   pdf.pipe(res);
// });

// // ---------- Supporting documents ----------
// const findExpense = async (req, res, next) => {
//   service.assertId(req.params.id);
//   req.expense = await M.Expense.findById(req.params.id);
//   if (!req.expense) throw service.fail(404, 'Expense not found');
//   next();
// };
// // Bills for spending from an advance are also open to Cash Advances users (bill upload is optional)
// const billAccess = (advanceCode) => {
//   const advanceGuard = allow('expenses.bills', advanceCode);
//   const expenseGuard = allow('expenses.bills');
//   return (req, res, next) => (req.expense.advance_id ? advanceGuard : expenseGuard)(req, res, next);
// };

// router.post('/expenses/:id/documents', findExpense, billAccess('cash_advances.record_spending'), expenseUpload, async (req, res) => {
//   req.expense.documents.push(...req.documents);
//   await req.expense.save();
//   ok(res, req.expense.documents, 201);
// });
// router.get('/expenses/:id/documents', findExpense, billAccess('cash_advances.view'), (req, res) => ok(res, req.expense.documents));
// // ?download=true saves the file, otherwise it opens in the browser
// router.get('/expenses/:id/documents/:docId', findExpense, billAccess('cash_advances.view'), (req, res, next) => {
//   const doc = req.expense.documents.id(req.params.docId);
//   if (!doc) throw service.fail(404, 'Document not found');
//   const file = path.join(DIR, path.basename(doc.stored_name));
//   if (!fs.existsSync(file)) throw service.fail(404, 'File is missing on the server');
//   res.setHeader('Content-Type', doc.mime_type);
//   const how = req.query.download === 'true' ? 'attachment' : 'inline';
//   res.setHeader('Content-Disposition', `${how}; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`);
//   fs.createReadStream(file).on('error', next).pipe(res);
// });

// // ---------- Contra and cash vouchers ----------
// router.get('/vouchers', allow('cash_vouchers.view'), async (req, res) => {
//   const type = ['contra', 'cash'].includes(req.query.type) ? { type: req.query.type } : {};
//   ok(res, await M.Voucher.find({ ...type, ...statusFilter(req.query), ...service.dateRange(req.query) })
//     .populate('expense_type_id', 'name')
//     .sort({ date: -1 })
//     .limit(1000));
// });
// router.post('/vouchers', allow('cash_vouchers.create'), async (req, res) =>
//   ok(res, await service.createVoucher(req.body || {}, req.user.id), 201)
// );
// router.get('/vouchers/:id', allow('cash_vouchers.view'), async (req, res) =>
//   ok(res, await service.getVoucher(req.params.id))
// );
// router.put('/vouchers/:id', allow('cash_vouchers.create'), async (req, res) =>
//   ok(res, await service.updateVoucher(req.params.id, req.body || {}, req.user))
// );
// router.get('/vouchers/:id/print', allow('cash_vouchers.view'), async (req, res) => {
//   const pdf = await service.voucherPdf(req.params.id);
//   res.setHeader('Content-Type', 'application/pdf');
//   res.setHeader('Content-Disposition', 'inline; filename=voucher.pdf');
//   pdf.pipe(res);
// });

// // ---------- Verification tab ----------
// router.get('/verification', allow('expenses.verify', 'expenses.reject', 'cash_vouchers.verify', 'cash_vouchers.reject'), async (req, res) => {
//   const [expenses, vouchers] = await Promise.all([
//     M.Expense.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
//     M.Voucher.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
//   ]);
//   ok(res, { expenses, vouchers });
// });
// router.put('/expenses/:id/verify', expenseDecision, async (req, res) =>
//   ok(res, await service.verify(M.Expense, req.params.id, req.body || {}, req.user.id))
// );
// router.put('/vouchers/:id/verify', voucherDecision, async (req, res) =>
//   ok(res, await service.verifyVoucher(req.params.id, req.body || {}, req.user))
// );

// module.exports = router;


// // Mounted at /api/v1/accounts. Express 5 forwards async errors to the error handler.
// const express = require('express');
// const mongoose = require('mongoose');
// const fs = require('fs');
// const path = require('path');
// const router = express.Router();

// const { verifyToken } = require('../../../middlewares/auth');
// const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');
// const M = require('../models/accountModels');
// const User = require('../../auth/models/User');
// require('../../rbac/models/Role');
// const Payment = require('../../fees/models/Payment');
// const service = require('../services/accountService');
// const { expenseUpload, DIR } = require('../middleware/expenseUpload');

// // ---------- Permissions: one per button, grouped by page -> accounts.<page>.<action> ----------
// // The codes are defined in config/permissionCatalog.js. Super Admin always passes; every other
// // user needs the permission ticked for them on their permissions page.

// // Runs one check and reports allowed / denied, however the check says "denied"
// // (next(err), a response, a throw or a rejected promise).
// const attempt = (check, req) =>
//   new Promise((resolve) => {
//     const deny = (err) => resolve({ ok: false, err });
//     const res = new Proxy(function () {}, { get: () => res, apply: () => { deny(); return res; } });
//     try {
//       const out = check(req, res, (err) => (err ? deny(err) : resolve({ ok: true })));
//       if (out && typeof out.catch === 'function') out.catch(deny);
//     } catch (err) {
//       deny(err);
//     }
//   });

// // Passes when ANY of the checks passes.
// const anyOf = (checks) => async (req, res, next) => {
//   let lastErr;
//   for (const check of checks) {
//     const result = await attempt(check, req);
//     if (result.ok) return next();
//     lastErr = result.err || lastErr;
//   }
//   return next(lastErr || Object.assign(new Error('You do not have permission to perform this action'), { statusCode: 403 }));
// };

// // allow('expenses.view')                               -> needs that permission
// // allow('salary_master.view', 'salary_entries.create') -> needs ANY one of these
// const allow = (...codes) => {
//   const checks = codes.map((c) => authorizeOrPermission(`accounts.${c}`, 'super_admin'));
//   const guard = checks.length === 1 ? checks[0] : anyOf(checks);
//   guard.permissions = codes.map((c) => `accounts.${c}`);
//   return guard;
// };

// // One endpoint, two buttons: the permission is picked from the request body.
// const choose = (test, whenTrue, whenFalse) => {
//   const guard = (req, res, next) => (test(req.body || {}) ? whenTrue : whenFalse)(req, res, next);
//   guard.permissions = [...whenTrue.permissions, ...whenFalse.permissions];
//   return guard;
// };
// // POST /expenses: with an advance_id it is "Record spending" (Cash Advances), otherwise "Add expense".
// const createExpenseGuard = choose((b) => b.advance_id, allow('cash_advances.record_spending'), allow('expenses.create'));
// // PUT .../verify: status "rejected" is the Reject button, anything else is Verify.
// const expenseDecision = choose((b) => b.status === 'rejected', allow('expenses.reject'), allow('expenses.verify'));
// const voucherDecision = choose((b) => b.status === 'rejected', allow('cash_vouchers.reject'), allow('cash_vouchers.verify'));

// const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
// const pick = (body = {}, keys) =>
//   Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
// const statusFilter = (q) =>
//   ['pending', 'verified', 'rejected', 'open', 'closed', 'active', 'inactive'].includes(q.status)
//     ? { status: q.status }
//     : {};

// router.use(verifyToken);

// // ---------- Fees (read only) ----------
// router.get('/fees', allow('account_ledger.view'), async (req, res) => {
//   ok(res, await Payment.find({ status: 'active', ...service.dateRange(req.query, 'payment_date') })
//     .populate('student_id', 'student_id full_name')
//     .sort({ payment_date: -1 })
//     .limit(1000));
// });

// // ---------- Ledger ----------
// // (POST /ledger has no button yet, so it is Super Admin only)
// router.get('/ledger', allow('account_ledger.view'), async (req, res) => ok(res, await service.getLedger(req.query)));
// router.post('/ledger', authorize('super_admin'), async (req, res) => {
//   const data = pick(req.body, ['date', 'account_name', 'direction', 'amount', 'narration']);
//   data.amount = service.toAmount(data.amount);
//   ok(res, await M.LedgerEntry.create({ ...data, created_by: req.user.id }), 201);
// });

// // ---------- Masters ----------
// // ---------- Staff list (all active users except students) ----------
// router.get('/staff', allow('salary_master.view'), async (req, res) => {
//   const [users, linked] = await Promise.all([
//     User.find({ is_active: true }).select('name email phone role').populate('role', 'name').sort({ name: 1 }).lean(),
//     M.SalaryMaster.distinct('user_id'),
//   ]);
//   const taken = new Set(linked.map(String));
//   ok(res, users
//     .filter((u) => u.role && u.role.name !== 'student')
//     .map((u) => ({
//       user_id: u._id,
//       staff_name: u.name,
//       role: u.role.name,
//       email: u.email,
//       phone: u.phone,
//       has_salary_master: taken.has(String(u._id)),
//     })));
// });

// // Fills staff_name from the selected account.
// const fillStaff = async (data, body = {}) => {
//   if (!body.user_id) return data;
//   const user = mongoose.isValidObjectId(body.user_id)
//     ? await User.findOne({ _id: body.user_id, is_active: true }).populate('role', 'name')
//     : null;
//   if (!user || user.role?.name === 'student') {
//     throw Object.assign(new Error('Staff not found'), { statusCode: 404 });
//   }
//   return { ...data, user_id: user._id, staff_name: user.name };
// };

// const master = (url, Model, fields, guards, prepare = (data) => data) => {
//   router.get(url, guards.list, async (req, res) => ok(res, await Model.find(statusFilter(req.query)).sort({ createdAt: -1 })));
//   router.post(url, guards.create, async (req, res) =>
//     ok(res, await Model.create({ ...(await prepare(pick(req.body, fields), req.body)), created_by: req.user.id }), 201)
//   );
//   router.put(`${url}/:id`, guards.update, async (req, res) => {
//     service.assertId(req.params.id);
//     const row = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
//       returnDocument: 'after',
//       runValidators: true,
//     });
//     if (!row) throw service.fail(404, 'Record not found');
//     ok(res, row);
//   });
// };
// // The list is also read by the Salary Entries page (Add salary entry picks from it).
// master('/salary-masters', M.SalaryMaster, ['staff_name', 'designation', 'basic', 'allowances', 'deductions', 'status'], {
//   list: allow('salary_master.view', 'salary_entries.view', 'salary_entries.create'),
//   create: allow('salary_master.create'),
//   update: allow('salary_master.update'),
// }, fillStaff);
// // The list feeds the expense-type dropdown on Expenses and Cash Advances, so those pages can read it too.
// // Editing a type has no button yet, so it is Super Admin only.
// master('/expense-types', M.ExpenseMaster, ['name', 'status'], {
//   list: allow('expense_master.view', 'expenses.view', 'expenses.create', 'cash_advances.view', 'cash_advances.record_spending'),
//   create: allow('expense_master.create'),
//   update: authorize('super_admin'),
// });

// // ---------- Salary entries ----------
// router.get('/salary-entries', allow('salary_entries.view'), async (req, res) =>
//   ok(res, await M.SalaryEntry.find(req.query.month ? { month: String(req.query.month) } : {}).sort({ month: -1 }))
// );
// router.post('/salary-entries', allow('salary_entries.create'), async (req, res) =>
//   ok(res, await service.createSalaryEntry(req.body || {}, req.user.id), 201)
// );

// // ---------- Advance cash ----------
// router.get('/advances', allow('cash_advances.view'), async (req, res) => {
//   const rows = await M.Advance.find(statusFilter(req.query)).sort({ date: -1 }).lean();
//   ok(res, rows.map((a) => ({
//     ...a,
//     balance: Math.round((a.amount - a.adjusted_amount - a.returned_amount) * 100) / 100,
//   })));
// });
// router.post('/advances', allow('cash_advances.create'), async (req, res) => {
//   const data = pick(req.body, ['given_to', 'purpose', 'date']);
//   data.amount = service.toAmount(req.body?.amount);
//   data.advance_no = await service.nextNumber('ADV');
//   ok(res, await M.Advance.create({ ...data, created_by: req.user.id }), 201);
// });
// router.get('/advances/:id/expenses', allow('cash_advances.view'), async (req, res) => {
//   service.assertId(req.params.id);
//   ok(res, await M.Expense.find({ advance_id: req.params.id }).populate('expense_type_id', 'name'));
// });
// router.post('/advances/:id/return', allow('cash_advances.return_rest'), async (req, res) =>
//   ok(res, await service.returnAdvance(req.params.id))
// );

// // ---------- Expenses ----------
// router.get('/expenses', allow('expenses.view'), async (req, res) =>
//   ok(res, await M.Expense.find({ ...statusFilter(req.query), ...service.dateRange(req.query) })
//     .populate('expense_type_id', 'name')
//     .sort({ date: -1 })
//     .limit(1000))
// );
// router.post('/expenses', createExpenseGuard, async (req, res) =>
//   ok(res, await service.createExpense(req.body || {}, req.user.id), 201)
// );
// router.get('/expense-summary', allow('expense_summary.view'), async (req, res) => ok(res, await service.getExpenseSummary(req.query)));
// router.get('/expenses/:id/print', allow('expenses.print'), async (req, res) => {
//   const pdf = await service.expensePdf(req.params.id);
//   res.setHeader('Content-Type', 'application/pdf');
//   res.setHeader('Content-Disposition', 'inline; filename=expense.pdf');
//   pdf.pipe(res);
// });

// // ---------- Supporting documents ----------
// const findExpense = async (req, res, next) => {
//   service.assertId(req.params.id);
//   req.expense = await M.Expense.findById(req.params.id);
//   if (!req.expense) throw service.fail(404, 'Expense not found');
//   next();
// };
// router.post('/expenses/:id/documents', allow('expenses.bills'), findExpense, expenseUpload, async (req, res) => {
//   req.expense.documents.push(...req.documents);
//   await req.expense.save();
//   ok(res, req.expense.documents, 201);
// });
// router.get('/expenses/:id/documents', allow('expenses.bills'), findExpense, (req, res) => ok(res, req.expense.documents));
// // ?download=true saves the file, otherwise it opens in the browser
// router.get('/expenses/:id/documents/:docId', allow('expenses.bills'), findExpense, (req, res, next) => {
//   const doc = req.expense.documents.id(req.params.docId);
//   if (!doc) throw service.fail(404, 'Document not found');
//   const file = path.join(DIR, path.basename(doc.stored_name));
//   if (!fs.existsSync(file)) throw service.fail(404, 'File is missing on the server');
//   res.setHeader('Content-Type', doc.mime_type);
//   const how = req.query.download === 'true' ? 'attachment' : 'inline';
//   res.setHeader('Content-Disposition', `${how}; filename*=UTF-8''${encodeURIComponent(doc.original_name)}`);
//   fs.createReadStream(file).on('error', next).pipe(res);
// });

// // ---------- Contra and cash vouchers ----------
// router.get('/vouchers', allow('cash_vouchers.view'), async (req, res) => {
//   const type = ['contra', 'cash'].includes(req.query.type) ? { type: req.query.type } : {};
//   ok(res, await M.Voucher.find({ ...type, ...statusFilter(req.query), ...service.dateRange(req.query) })
//     .sort({ date: -1 })
//     .limit(1000));
// });
// router.post('/vouchers', allow('cash_vouchers.create'), async (req, res) =>
//   ok(res, await service.createVoucher(req.body || {}, req.user.id), 201)
// );

// // ---------- Verification tab ----------
// router.get('/verification', allow('expenses.verify', 'expenses.reject', 'cash_vouchers.verify', 'cash_vouchers.reject'), async (req, res) => {
//   const [expenses, vouchers] = await Promise.all([
//     M.Expense.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
//     M.Voucher.find({ status: 'pending' }).sort({ date: 1 }),
//   ]);
//   ok(res, { expenses, vouchers });
// });
// router.put('/expenses/:id/verify', expenseDecision, async (req, res) =>
//   ok(res, await service.verify(M.Expense, req.params.id, req.body || {}, req.user.id))
// );
// router.put('/vouchers/:id/verify', voucherDecision, async (req, res) =>
//   ok(res, await service.verify(M.Voucher, req.params.id, req.body || {}, req.user.id))
// );

// module.exports = router;
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const { verifyToken } = require('../../../middlewares/auth');
const { authorize, authorizeOrPermission } = require('../../../middlewares/authorize');
const M = require('../models/accountModels');
const User = require('../../auth/models/User');
require('../../rbac/models/Role');
const Payment = require('../../fees/models/Payment');
const service = require('../services/accountService');
const { expenseUpload, DIR } = require('../middleware/expenseUpload');

// ---------- Permissions: one per button, grouped by page -> accounts.<page>.<action> ----------
// The codes are defined in config/permissionCatalog.js. Super Admin always passes; every other
// user needs the permission ticked for them on their permissions page.

// Runs one check and reports allowed / denied, however the check says "denied"
// (next(err), a response, a throw or a rejected promise).
const attempt = (check, req) =>
  new Promise((resolve) => {
    const deny = (err) => resolve({ ok: false, err });
    const res = new Proxy(function () {}, { get: () => res, apply: () => { deny(); return res; } });
    try {
      const out = check(req, res, (err) => (err ? deny(err) : resolve({ ok: true })));
      if (out && typeof out.catch === 'function') out.catch(deny);
    } catch (err) {
      deny(err);
    }
  });

// Passes when ANY of the checks passes.
const anyOf = (checks) => async (req, res, next) => {
  let lastErr;
  for (const check of checks) {
    const result = await attempt(check, req);
    if (result.ok) return next();
    lastErr = result.err || lastErr;
  }
  return next(lastErr || Object.assign(new Error('You do not have permission to perform this action'), { statusCode: 403 }));
};

// allow('expenses.view')                               -> needs that permission
// allow('salary_master.view', 'salary_entries.create') -> needs ANY one of these
const allow = (...codes) => {
  const checks = codes.map((c) => authorizeOrPermission(`accounts.${c}`, 'super_admin'));
  const guard = checks.length === 1 ? checks[0] : anyOf(checks);
  guard.permissions = codes.map((c) => `accounts.${c}`);
  return guard;
};

// One endpoint, two buttons: the permission is picked from the request body.
const choose = (test, whenTrue, whenFalse) => {
  const guard = (req, res, next) => (test(req.body || {}) ? whenTrue : whenFalse)(req, res, next);
  guard.permissions = [...whenTrue.permissions, ...whenFalse.permissions];
  return guard;
};
// POST /expenses: with an advance_id it is "Record spending" (Cash Advances), otherwise "Add expense".
const createExpenseGuard = choose((b) => b.advance_id, allow('cash_advances.record_spending'), allow('expenses.create'));
// PUT .../verify: status "rejected" is the Reject button, anything else is Verify.
const expenseDecision = choose((b) => b.status === 'rejected', allow('expenses.reject'), allow('expenses.verify'));
const voucherDecision = choose((b) => b.status === 'rejected', allow('cash_vouchers.reject'), allow('cash_vouchers.verify'));

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const pick = (body = {}, keys) =>
  Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const statusFilter = (q) =>
  ['pending', 'verified', 'rejected', 'open', 'closed', 'active', 'inactive'].includes(q.status)
    ? { status: q.status }
    : {};

router.use(verifyToken);

// ---------- Fees (read only) ----------
router.get('/fees', allow('account_ledger.view'), async (req, res) => {
  ok(res, await Payment.find({ status: 'active', ...service.dateRange(req.query, 'payment_date') })
    .populate('student_id', 'student_id full_name')
    .sort({ payment_date: -1 })
    .limit(1000));
});

// ---------- Ledger ----------
// (POST /ledger has no button yet, so it is Super Admin only)
router.get('/ledger', allow('account_ledger.view'), async (req, res) => ok(res, await service.getLedger(req.query)));
router.post('/ledger', authorize('super_admin'), async (req, res) => {
  const data = pick(req.body, ['date', 'account_name', 'direction', 'amount', 'narration']);
  data.amount = service.toAmount(data.amount);
  ok(res, await M.LedgerEntry.create({ ...data, created_by: req.user.id }), 201);
});

// ---------- Masters ----------
// ---------- Staff list (all active users except students) ----------
router.get('/staff', allow('salary_master.view'), async (req, res) => {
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

const master = (url, Model, fields, guards, prepare = (data) => data) => {
  router.get(url, guards.list, async (req, res) => ok(res, await Model.find(statusFilter(req.query)).sort({ createdAt: -1 })));
  router.post(url, guards.create, async (req, res) =>
    ok(res, await Model.create({ ...(await prepare(pick(req.body, fields), req.body)), created_by: req.user.id }), 201)
  );
  router.put(`${url}/:id`, guards.update, async (req, res) => {
    service.assertId(req.params.id);
    const row = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!row) throw service.fail(404, 'Record not found');
    ok(res, row);
  });
};
// The list is also read by the Salary Entries page (Add salary entry picks from it).
master('/salary-masters', M.SalaryMaster, ['staff_name', 'designation', 'basic', 'allowances', 'deductions', 'status'], {
  list: allow('salary_master.view', 'salary_entries.view', 'salary_entries.create'),
  create: allow('salary_master.create'),
  update: allow('salary_master.update'),
}, fillStaff);
// The list feeds the expense-type dropdown on Expenses and Cash Advances, so those pages can read it too.
// Editing a type has no button yet, so it is Super Admin only.
master('/expense-types', M.ExpenseMaster, ['name', 'status'], {
  list: allow('expense_master.view', 'expenses.view', 'expenses.create', 'cash_advances.view', 'cash_advances.record_spending', 'cash_vouchers.create'),
  create: allow('expense_master.create'),
  update: authorize('super_admin'),
});

// ---------- Salary entries ----------
router.get('/salary-entries', allow('salary_entries.view'), async (req, res) =>
  ok(res, await M.SalaryEntry.find(req.query.month ? { month: String(req.query.month) } : {}).sort({ month: -1 }))
);
router.post('/salary-entries', allow('salary_entries.create'), async (req, res) =>
  ok(res, await service.createSalaryEntry(req.body || {}, req.user.id), 201)
);

// ---------- Advance cash ----------
router.get('/advances', allow('cash_advances.view'), async (req, res) => {
  const rows = await M.Advance.find(statusFilter(req.query)).sort({ date: -1 }).lean();
  ok(res, rows.map((a) => ({
    ...a,
    spent: a.adjusted_amount,
    balance: Math.round((a.amount - a.adjusted_amount - a.returned_amount) * 100) / 100,
  })));
});
router.post('/advances', allow('cash_advances.create'), async (req, res) => {
  const data = pick(req.body, ['given_to', 'purpose', 'date']);
  data.amount = service.toAmount(req.body?.amount);
  data.advance_no = await service.nextNumber('ADV');
  ok(res, await M.Advance.create({ ...data, created_by: req.user.id }), 201);
});
router.get('/advances/:id/expenses', allow('cash_advances.view'), async (req, res) => {
  service.assertId(req.params.id);
  ok(res, await M.Expense.find({ advance_id: req.params.id }).populate('expense_type_id', 'name'));
});
router.post('/advances/:id/return', allow('cash_advances.return_rest'), async (req, res) =>
  ok(res, await service.returnAdvance(req.params.id))
);

// ---------- Expenses ----------
router.get('/expenses', allow('expenses.view'), async (req, res) =>
  ok(res, await M.Expense.find({ ...statusFilter(req.query), ...service.dateRange(req.query) })
    .populate('expense_type_id', 'name')
    .sort({ date: -1 })
    .limit(1000))
);
router.post('/expenses', createExpenseGuard, async (req, res) =>
  ok(res, await service.createExpense(req.body || {}, req.user.id), 201)
);
router.get('/expense-summary', allow('expense_summary.view'), async (req, res) => ok(res, await service.getExpenseSummary(req.query)));
router.get('/expenses/:id/print', allow('expenses.print'), async (req, res) => {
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
// Bills for spending from an advance are also open to Cash Advances users (bill upload is optional)
const billAccess = (advanceCode) => {
  const advanceGuard = allow('expenses.bills', advanceCode);
  const expenseGuard = allow('expenses.bills');
  return (req, res, next) => (req.expense.advance_id ? advanceGuard : expenseGuard)(req, res, next);
};

router.post('/expenses/:id/documents', findExpense, billAccess('cash_advances.record_spending'), expenseUpload, async (req, res) => {
  req.expense.documents.push(...req.documents);
  await req.expense.save();
  ok(res, req.expense.documents, 201);
});
router.get('/expenses/:id/documents', findExpense, billAccess('cash_advances.view'), (req, res) => ok(res, req.expense.documents));
// ?download=true saves the file, otherwise it opens in the browser
router.get('/expenses/:id/documents/:docId', findExpense, billAccess('cash_advances.view'), (req, res, next) => {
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
router.get('/vouchers', allow('cash_vouchers.view'), async (req, res) => {
  const type = ['contra', 'cash'].includes(req.query.type) ? { type: req.query.type } : {};
  ok(res, await M.Voucher.find({ ...type, ...statusFilter(req.query), ...service.dateRange(req.query) })
    .populate('expense_type_id', 'name')
    .sort({ date: -1 })
    .limit(1000));
});
router.post('/vouchers', allow('cash_vouchers.create'), async (req, res) =>
  ok(res, await service.createVoucher(req.body || {}, req.user.id), 201)
);
router.get('/vouchers/:id', allow('cash_vouchers.view'), async (req, res) =>
  ok(res, await service.getVoucher(req.params.id))
);
router.put('/vouchers/:id', allow('cash_vouchers.create'), async (req, res) =>
  ok(res, await service.updateVoucher(req.params.id, req.body || {}, req.user))
);
router.get('/vouchers/:id/print', allow('cash_vouchers.view'), async (req, res) => {
  const pdf = await service.voucherPdf(req.params.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename=voucher.pdf');
  pdf.pipe(res);
});

// ---------- Verification tab ----------
router.get('/verification', allow('expenses.verify', 'expenses.reject', 'cash_vouchers.verify', 'cash_vouchers.reject'), async (req, res) => {
  const [expenses, vouchers] = await Promise.all([
    M.Expense.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
    M.Voucher.find({ status: 'pending' }).populate('expense_type_id', 'name').sort({ date: 1 }),
  ]);
  ok(res, { expenses, vouchers });
});
router.put('/expenses/:id/verify', expenseDecision, async (req, res) =>
  ok(res, await service.verify(M.Expense, req.params.id, req.body || {}, req.user.id))
);
router.put('/vouchers/:id/verify', voucherDecision, async (req, res) =>
  ok(res, await service.verifyVoucher(req.params.id, req.body || {}, req.user))
);

module.exports = router;