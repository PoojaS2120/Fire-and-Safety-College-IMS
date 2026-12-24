// const mongoose = require('mongoose');

// const concessionSchema = new mongoose.Schema(
//   {
//     name: { type: String, required: true, trim: true },
//     code: {
//       type: String,
//       required: true,
//       unique: true,
//       uppercase: true,
//       trim: true,
//     },
//     type: {
//       type: String,
//       enum: ['percentage', 'fixed'],
//       required: true,
//     },
//     value: { type: Number, required: true, min: 0 },
//     concession_type: {
//       type: String,
//       enum: ['group', 'old_student', 'merit', 'custom'],
//       required: true,
//     },
//     min_students: { type: Number, default: 1, min: 1 },
//     applicable_to: {
//       type: String,
//       enum: ['all_fees', 'specific_fees'],
//       default: 'all_fees',
//     },
//     specific_fee_ids: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: 'FeeComponent',
//       },
//     ],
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

// concessionSchema.index({ status: 1, concession_type: 1 });

// module.exports = mongoose.model('ConcessionMaster', concessionSchema);
// const mongoose = require('mongoose');

// const concessionSchema = new mongoose.Schema(
//   {
//     name: { type: String, required: true, trim: true },
//     code: {
//       type: String,
//       required: true,
//       unique: true,
//       uppercase: true,
//       trim: true,
//     },
//     type: {
//       type: String,
//       enum: ['percentage', 'fixed'],
//       required: true,
//     },
//     value: { type: Number, required: true, min: 0 },
//     concession_type: {
//       type: String,
//       enum: ['group', 'old_student', 'merit', 'custom'],
//       required: true,
//     },
//     min_students: { type: Number, default: 1, min: 1 },
//     applicable_to: {
//       type: String,
//       enum: ['all_fees', 'specific_fees'],
//       default: 'all_fees',
//     },
//     specific_fee_ids: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: 'FeeComponent',
//       },
//     ],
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

// concessionSchema.index({ status: 1, concession_type: 1 });

// module.exports = mongoose.model('ConcessionMaster', concessionSchema);

// // Concession is allowed only on tuition fee components.
// // Also matches the "Tution" spelling used in existing data.
// const isTuition = (name) => /\btui?tion\b/i.test(String(name || ''));

// // Returns a copy of the concession that applies only to tuition components
// const limitToTuition = (concession, components = []) => {
//   if (!concession) return concession;

//   const plain = concession.toObject ? concession.toObject() : concession;
//   const selected = (plain.specific_fee_ids || []).map(String);

//   return {
//     ...plain,
//     applicable_to: 'specific_fees',
//     specific_fee_ids: components
//       .filter((c) => isTuition(c.name))
//       .map((c) => c._id)
//       .filter((id) => plain.applicable_to === 'all_fees' || selected.includes(String(id))),
//   };
// };

// module.exports.isTuition = isTuition;
// module.exports.limitToTuition = limitToTuition;
const mongoose = require('mongoose');

const concessionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['percentage', 'fixed'],
      required: true,
    },
    value: { type: Number, required: true, min: 0 },
    concession_type: {
      type: String,
      enum: ['group', 'old_student', 'merit', 'custom'],
      required: true,
    },
    min_students: { type: Number, default: 1, min: 1 },
    applicable_to: {
      type: String,
      enum: ['all_fees', 'specific_fees'],
      default: 'all_fees',
    },
    specific_fee_ids: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FeeComponent',
      },
    ],
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

concessionSchema.index({ status: 1, concession_type: 1 });

module.exports = mongoose.model('ConcessionMaster', concessionSchema);

// Concession is allowed only on tuition fee components.
// Also matches the "Tution" spelling used in existing data.
const isTuition = (name) => /\btui?tion\b/i.test(String(name || ''));

// Returns a copy of the concession that applies only to tuition components
const limitToTuition = (concession, components = []) => {
  if (!concession) return concession;

  const plain = concession.toObject ? concession.toObject() : concession;
  const selected = (plain.specific_fee_ids || []).map(String);

  return {
    ...plain,
    applicable_to: 'specific_fees',
    specific_fee_ids: components
      .filter((c) => isTuition(c.name))
      .map((c) => c._id)
      .filter((id) => plain.applicable_to === 'all_fees' || selected.includes(String(id))),
  };
};

module.exports.isTuition = isTuition;
module.exports.limitToTuition = limitToTuition;
