// const mongoose = require('mongoose');

// const courseSchema = new mongoose.Schema({
//   name: { type: String, required: true, unique: true },
//   duration: { type: String, required: true }, // e.g., "6 months"
//   description: { type: String },
//   status: { type: String, enum: ['active', 'inactive'], default: 'active' },
//   created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
// }, { timestamps: true });

// module.exports = mongoose.model('Course', courseSchema);
const mongoose = require('mongoose');

// Course-level (total fee) installment plans: applied on the WHOLE course fee.
const coursePlanSchema = new mongoose.Schema(
  {
    plan_name: { type: String, required: true, trim: true },
    number_of_installments: { type: Number, required: true, min: 2, max: 12 },
    total_amount: { type: Number, required: true, min: 0 },
    installment_amounts: [{ type: Number, min: 0, required: true }],
    due_days_from_start: [{ type: Number, default: 0, min: 0 }],
  },
  { _id: true }
);

const courseSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  duration: { type: String, required: true }, // e.g., "6 months"
  description: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  installment_plans: { type: [coursePlanSchema], default: [] },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);