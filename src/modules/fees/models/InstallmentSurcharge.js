// backend/src/modules/fees/models/InstallmentSurcharge.js
const mongoose = require('mongoose');

const surchargeSchema = new mongoose.Schema(
  {
    // "2 installments → 2000" is one doc
    number_of_installments: { type: Number, required: true, min: 1, max: 12 },
    // 'flat'  → add this amount once
    // 'per_installment' → amount × number_of_installments
    type: { type: String, enum: ['flat', 'per_installment'], default: 'flat' },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

surchargeSchema.index({ number_of_installments: 1 }, { unique: true });

// Return surcharge amount for a given count
surchargeSchema.statics.amountFor = async function (count) {
  const row = await this.findOne({ number_of_installments: count, status: 'active' });
  if (!row) return 0;
  return row.type === 'per_installment'
    ? Math.round(row.amount * count * 100) / 100
    : row.amount;
};

module.exports = mongoose.model('InstallmentSurcharge', surchargeSchema);