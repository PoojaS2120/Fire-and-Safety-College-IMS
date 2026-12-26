// const mongoose = require('mongoose');

// const { Schema } = mongoose;
// const userRef = { type: Schema.Types.ObjectId, ref: 'User', default: null };
// const money = { type: Number, required: true, min: 0.01 };
// const text = { type: String, trim: true, maxlength: 500 };
// const opts = { timestamps: true };

// const review = {
//   status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
//   verified_by: userRef,
//   verified_at: { type: Date, default: null },
//   verify_remark: text,
//   created_by: userRef,
// };

// const ledgerEntry = new Schema(
//   {
//     date: { type: Date, required: true, default: Date.now },
//     account_name: { ...text, required: true },
//     direction: { type: String, enum: ['in', 'out'], required: true },
//     amount: money,
//     narration: text,
//     created_by: userRef,
//   },
//   opts
// );

// const salaryMaster = new Schema(
//   {
//     // linked login account; empty for staff without a login
//     user_id: { type: Schema.Types.ObjectId, ref: 'User' },
//     staff_name: { ...text, required: true },
//     designation: text,
//     basic: { type: Number, required: true, min: 0 },
//     allowances: { type: Number, default: 0, min: 0 },
//     deductions: { type: Number, default: 0, min: 0 },
//     status: { type: String, enum: ['active', 'inactive'], default: 'active' },
//     created_by: userRef,
//   },
//   opts
// );

// // one salary master per staff account
// salaryMaster.index(
//   { user_id: 1 },
//   { unique: true, partialFilterExpression: { user_id: { $type: 'objectId' } } }
// );

// const salaryEntry = new Schema(
//   {
//     salary_master_id: { type: Schema.Types.ObjectId, ref: 'SalaryMaster', required: true },
//     staff_name: String, // snapshot
//     month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
//     basic: Number,
//     allowances: Number,
//     deductions: Number,
//     allowance_reason: { type: String, trim: true, maxlength: 200 },
//     deduction_reason: { type: String, trim: true, maxlength: 200 },
//     net: money,
//     paid_date: { type: Date, default: Date.now },
//     mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque'], default: 'bank' },
//     created_by: userRef,
//   },
//   opts
// );
// salaryEntry.index({ salary_master_id: 1, month: 1 }, { unique: true });

// const expenseMaster = new Schema(
//   {
//     name: { ...text, required: true, unique: true },
//     status: { type: String, enum: ['active', 'inactive'], default: 'active' },
//     created_by: userRef,
//   },
//   opts
// );

// const document = new Schema(
//   {
//     original_name: String,
//     stored_name: String,
//     mime_type: String,
//     size: Number,
//     uploaded_by: userRef,
//   },
//   { timestamps: true }
// );

// const expense = new Schema(
//   {
//     expense_no: { type: String, unique: true, required: true },
//     expense_type_id: { type: Schema.Types.ObjectId, ref: 'ExpenseMaster', required: true },
//     amount: money,
//     reason: { ...text, required: true },
//     date: { type: Date, required: true, default: Date.now },
//     mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque'], default: 'cash' },
//     advance_id: { type: Schema.Types.ObjectId, ref: 'Advance', default: null },
//     documents: [document],
//     ...review,
//   },
//   opts
// );
// expense.index({ date: -1 });

// const voucher = new Schema(
//   {
//     voucher_no: { type: String, unique: true, required: true },
//     type: { type: String, enum: ['contra', 'cash'], required: true },
//     // cash voucher only: money received (in) or paid (out)
//     direction: { type: String, enum: ['in', 'out', null], default: null },
//     from_account: { ...text, required: true },
//     to_account: { ...text, required: true },
//     amount: money,
//     date: { type: Date, required: true, default: Date.now },
//     narration: text,
//     // cash voucher only: receipt name (received from / paid to), place and expense head
//     party_name: { type: String, trim: true, maxlength: 150 },
//     place: { type: String, trim: true, maxlength: 100 },
//     expense_type_id: { type: Schema.Types.ObjectId, ref: 'ExpenseMaster', default: null }, // cash payment head
//     ...review,
//   },
//   opts
// );

// const advance = new Schema(
//   {
//     advance_no: { type: String, unique: true, required: true },
//     given_to: { ...text, required: true },
//     purpose: text,
//     amount: money,
//     adjusted_amount: { type: Number, default: 0 },
//     returned_amount: { type: Number, default: 0 },
//     returned_at: { type: Date, default: null },
//     date: { type: Date, required: true, default: Date.now },
//     status: { type: String, enum: ['open', 'closed'], default: 'open' },
//     created_by: userRef,
//   },
//   opts
// );

// module.exports = {
//   LedgerEntry: mongoose.model('LedgerEntry', ledgerEntry),
//   SalaryMaster: mongoose.model('SalaryMaster', salaryMaster),
//   SalaryEntry: mongoose.model('SalaryEntry', salaryEntry),
//   ExpenseMaster: mongoose.model('ExpenseMaster', expenseMaster),
//   Expense: mongoose.model('Expense', expense),
//   Voucher: mongoose.model('Voucher', voucher),
//   Advance: mongoose.model('Advance', advance),
// };

const mongoose = require('mongoose');

const { Schema } = mongoose;
const userRef = { type: Schema.Types.ObjectId, ref: 'User', default: null };
const money = { type: Number, required: true, min: 0.01 };
const text = { type: String, trim: true, maxlength: 500 };
const opts = { timestamps: true };

const review = {
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  verified_by: userRef,
  verified_at: { type: Date, default: null },
  verify_remark: text,
  created_by: userRef,
};

const ledgerEntry = new Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    account_name: { ...text, required: true },
    direction: { type: String, enum: ['in', 'out'], required: true },
    amount: money,
    narration: text,
    created_by: userRef,
  },
  opts
);

const salaryMaster = new Schema(
  {
    // linked login account; empty for staff without a login
    user_id: { type: Schema.Types.ObjectId, ref: 'User' },
    staff_name: { ...text, required: true },
    designation: text,
    basic: { type: Number, required: true, min: 0 },
    allowances: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    created_by: userRef,
  },
  opts
);

// one salary master per staff account
salaryMaster.index(
  { user_id: 1 },
  { unique: true, partialFilterExpression: { user_id: { $type: 'objectId' } } }
);

const salaryEntry = new Schema(
  {
    salary_master_id: { type: Schema.Types.ObjectId, ref: 'SalaryMaster', required: true },
    staff_name: String, // snapshot
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    basic: Number,
    allowances: Number,
    deductions: Number,
    allowance_reason: { type: String, trim: true, maxlength: 200 },
    deduction_reason: { type: String, trim: true, maxlength: 200 },
    net: money,
    paid_date: { type: Date, default: Date.now },
    mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque'], default: 'bank' },
    ...review, // status, verified_by, verified_at, verify_remark, created_by
  },
  opts
);
salaryEntry.index({ salary_master_id: 1, month: 1 }, { unique: true });

const expenseMaster = new Schema(
  {
    name: { ...text, required: true, unique: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    created_by: userRef,
  },
  opts
);

const document = new Schema(
  {
    original_name: String,
    stored_name: String,
    mime_type: String,
    size: Number,
    uploaded_by: userRef,
  },
  { timestamps: true }
);

const expense = new Schema(
  {
    expense_no: { type: String, unique: true, required: true },
    expense_type_id: { type: Schema.Types.ObjectId, ref: 'ExpenseMaster', required: true },
    amount: money,
    reason: { ...text, required: true },
    date: { type: Date, required: true, default: Date.now },
    mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque'], default: 'cash' },
    advance_id: { type: Schema.Types.ObjectId, ref: 'Advance', default: null },
    documents: [document],
    ...review,
  },
  opts
);
expense.index({ date: -1 });

const voucher = new Schema(
  {
    voucher_no: { type: String, unique: true, required: true },
    type: { type: String, enum: ['contra', 'cash'], required: true },
    // cash voucher only: money received (in) or paid (out)
    direction: { type: String, enum: ['in', 'out', null], default: null },
    from_account: { ...text, required: true },
    to_account: { ...text, required: true },
    amount: money,
    date: { type: Date, required: true, default: Date.now },
    narration: text,
    // cash voucher only: receipt name (received from / paid to), place and expense head
    party_name: { type: String, trim: true, maxlength: 150 },
    place: { type: String, trim: true, maxlength: 100 },
    expense_type_id: { type: Schema.Types.ObjectId, ref: 'ExpenseMaster', default: null }, // cash payment head
    ...review,
  },
  opts
);

const advance = new Schema(
  {
    advance_no: { type: String, unique: true, required: true },
    given_to: { ...text, required: true },
    purpose: text,
    amount: money,
    adjusted_amount: { type: Number, default: 0 },
    returned_amount: { type: Number, default: 0 },
    returned_at: { type: Date, default: null },
    date: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    created_by: userRef,
  },
  opts
);

module.exports = {
  LedgerEntry: mongoose.model('LedgerEntry', ledgerEntry),
  SalaryMaster: mongoose.model('SalaryMaster', salaryMaster),
  SalaryEntry: mongoose.model('SalaryEntry', salaryEntry),
  ExpenseMaster: mongoose.model('ExpenseMaster', expenseMaster),
  Expense: mongoose.model('Expense', expense),
  Voucher: mongoose.model('Voucher', voucher),
  Advance: mongoose.model('Advance', advance),
};