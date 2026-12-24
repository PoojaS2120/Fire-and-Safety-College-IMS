
// const mongoose = require('mongoose');

// const paymentSchema = new mongoose.Schema(
//   {
//     student_id: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'Student',
//       required: true,
//     },

//     amount: {
//       type: Number,
//       required: true,
//       min: 0.01,
//     },
//     card_charge: { type: Number, default: 0, min: 0 }, // 2% on card payments
//     total_amount: { type: Number, default: null }, // amount + card_charge
//     balance_after: {
//     type: Number,
//     min: 0,
//     required: false,
//     default: null,
//     },

//     payment_date: {
//       type: Date,
//       required: true,
//       default: Date.now,
//     },

//     mode: {
//       type: String,
//       enum: ['cash', 'upi', 'card', 'bank', 'cheque'],
//       required: true,
//     },

//     reference_no: {
//       type: String,
//       trim: true,
//       maxlength: 60,
//       default: null,
//     },

//     receipt_no: {
//       type: String,
//       unique: true,
//       required: true,
//       trim: true,
//     },

//     status: {
//       type: String,
//       enum: ['active', 'cancelled'],
//       default: 'active',
//       required: true,
//     },

//     created_by: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User',
//       required: true,
//     },

//     cancelled_by: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User',
//       default: null,
//     },

//     cancel_reason: {
//       type: String,
//       trim: true,
//       default: null,
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model('Payment', paymentSchema);
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    card_charge: { type: Number, default: 0, min: 0 }, // 2% on card payments
    total_amount: { type: Number, default: null }, // amount + card_charge
    balance_after: {
    type: Number,
    min: 0,
    required: false,
    default: null,
    },

    payment_date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    mode: {
      type: String,
      enum: ['cash', 'upi', 'credit_card', 'debit_card', 'card', 'bank', 'cheque'], // 'card' = old records only
      required: true,
    },

    reference_no: {
      type: String,
      trim: true,
      maxlength: 60,
      default: null,
    },

    receipt_no: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
      required: true,
    },

    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    cancelled_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    cancel_reason: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);