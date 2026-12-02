

// const mongoose = require('mongoose');

// const installmentPlanSchema = new mongoose.Schema(
//   {
//     plan_name: {
//       type: String,
//       required: true,
//       trim: true,
//       // e.g., "2 Installments", "4 Installments (Quarterly)"
//     },
//     number_of_installments: {
//       type: Number,
//       required: true,
//       min: 2,
//       max: 12,
//     },
//     total_amount: {
//       type: Number,
//       required: true,
//       min: 0,
//       // The total the student pays under this plan (typically > one_time_amount)
//     },
//     // Custom amounts per installment. Length must equal number_of_installments.
//     // Sum of these MUST equal total_amount (validated in service + UI).
//     installment_amounts: [
//       {
//         type: Number,
//         min: 0,
//         required: true,
//       },
//     ],
//     // Optional: due dates relative to admission (in days)
//     due_days_from_start: [
//       {
//         type: Number,
//         default: 0,
//         min: 0,
//       },
//     ],
//   },
//   { _id: true }
// );

// const feeComponentSchema = new mongoose.Schema(
//   {
//     course_id: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Course',
//       required: true,
//     },
//     name: {
//       type: String,
//       required: true,
//       trim: true,
//     },

//     // ===== ONE-TIME PAYMENT =====
//     one_time_amount: {
//       type: Number,
//       required: true,
//       min: 0,
//     },

//     // ===== INSTALLMENT PLANS =====
//     installment_plans: {
//       type: [installmentPlanSchema],
//       default: [],
//     },

//     required_for_exam: {
//       type: Boolean,
//       default: false,
//     },
//     status: {
//       type: String,
//       enum: ['active', 'inactive'],
//       default: 'active',
//     },

//     created_by: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User',
//       default: null,
//     },
//   },
//   { timestamps: true }
// );

// feeComponentSchema.index({ course_id: 1, status: 1 });

// module.exports = mongoose.model('FeeComponent', feeComponentSchema);


const mongoose = require('mongoose');

const installmentPlanSchema = new mongoose.Schema(
  {
    plan_name: { type: String, required: true, trim: true },
    number_of_installments: { type: Number, required: true, min: 2, max: 12 },
    total_amount: { type: Number, required: true, min: 0 },
    installment_amounts: [{ type: Number, min: 0, required: true }],
    due_days_from_start: [{ type: Number, default: 0, min: 0 }],
  },
  { _id: true }
);

const feeComponentSchema = new mongoose.Schema(
  {
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },

    // ✅ Category master link
    fee_category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeCategory',
      required: true,
    },

    name: { type: String, required: true, trim: true }, // snapshot of category name
    one_time_amount: { type: Number, required: true, min: 0 },

    // ✅ Override category default; null = inherit from category
    payment_rule: {
      type: String,
      enum: ['splittable', 'single', null],
      default: null,
    },
    is_eligibility_gate: { type: Boolean, default: null }, // null = inherit

    installment_plans: { type: [installmentPlanSchema], default: [] },
    required_for_exam: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

feeComponentSchema.index({ course_id: 1, status: 1 });
feeComponentSchema.index({ course_id: 1, fee_category_id: 1 });

module.exports = mongoose.model('FeeComponent', feeComponentSchema);