// backend/src/modules/fees/models/FeeCategory.js
const mongoose = require('mongoose');

const feeCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    description: { type: String, default: null },
    // Default payment rule for components that pick this category.
    // Can be overridden per component.
    default_payment_rule: {
      type: String,
      enum: ['splittable', 'single'],
      default: 'splittable',
    },
    // Optional: category is a gate (student can't progress until paid)
    is_eligibility_gate: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FeeCategory', feeCategorySchema);