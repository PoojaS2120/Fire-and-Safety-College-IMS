
// const mongoose = require('mongoose');

// const studentFeeSchema = new mongoose.Schema(
//   {
//     student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
//     course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },

//     // null when the row is a plan-level surcharge
//     fee_component_id: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeComponent', default: null },
//     fee_name: { type: String, required: true },

//     // ✅ New flags
//     is_surcharge: { type: Boolean, default: false },
//     is_eligibility_gate: { type: Boolean, default: false },

//     original_amount: { type: Number, default: 0 },
//     concession_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ConcessionMaster', default: null },
//     concession_amount: { type: Number, default: 0 },
//     concession_reason: { type: String, default: null },

//     amount_due: { type: Number, required: true },
//     amount_paid: { type: Number, default: 0 },

//     installment_number: { type: Number, required: true },
//     total_installments: { type: Number, required: true },

//     due_date: { type: Date, required: true },
//     required_for_exam: { type: Boolean, default: false },
//     status: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
//     updated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
//   },
//   { timestamps: true }
// );

// studentFeeSchema.index({ student_id: 1, course_id: 1 });
// studentFeeSchema.index({ student_id: 1, is_eligibility_gate: 1, status: 1 });

// // module.exports = mongoose.model('StudentFee', studentFeeSchema);

// const StudentFee = mongoose.model('StudentFee', studentFeeSchema);

// // The active schema declares NO unique index on StudentFee.
// // Drop any leftover unique index created by an older schema version.
// async function dropStaleUniqueIndexes() {
//   try {
//     const indexes = await StudentFee.collection.indexes();
//     for (const idx of indexes) {
//       if (idx.unique && idx.name !== '_id_') {
//         await StudentFee.collection.dropIndex(idx.name);
//         console.log(`[StudentFee] Dropped stale unique index: ${idx.name}`);
//       }
//     }
//   } catch (err) {
//     // NamespaceNotFound = collection doesn't exist yet, nothing to clean.
//     if (err.codeName !== 'NamespaceNotFound' && err.code !== 26) {
//       console.error('[StudentFee] Index cleanup failed:', err.message);
//     }
//   }
// }

// if (mongoose.connection.readyState === 1) {
//   dropStaleUniqueIndexes();
// } else {
//   mongoose.connection.once('open', dropStaleUniqueIndexes);
// }

// module.exports = StudentFee;

const mongoose = require('mongoose');

const studentFeeSchema = new mongoose.Schema(
  {
    student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    course_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },

    // null when the row is a plan-level surcharge
    fee_component_id: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeComponent', default: null },
    fee_name: { type: String, required: true },

    // ✅ New flags
    is_surcharge: { type: Boolean, default: false },
    is_eligibility_gate: { type: Boolean, default: false },

    original_amount: { type: Number, default: 0 },
    concession_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ConcessionMaster', default: null },
    concession_amount: { type: Number, default: 0 },
    concession_reason: { type: String, default: null },

    amount_due: { type: Number, required: true },
    amount_paid: { type: Number, default: 0 },

    installment_number: { type: Number, required: true },
    total_installments: { type: Number, required: true },

    due_date: { type: Date, required: true },
    required_for_exam: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
    // Call remark from the Fees Reminder page. Staff only, so it is hidden unless asked for.
    fee_remark: { type: String, trim: true, maxlength: 500, select: false },
    fee_remark_at: { type: Date, select: false },
    updated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

studentFeeSchema.index({ student_id: 1, course_id: 1 });
studentFeeSchema.index({ student_id: 1, is_eligibility_gate: 1, status: 1 });

// module.exports = mongoose.model('StudentFee', studentFeeSchema);

const StudentFee = mongoose.model('StudentFee', studentFeeSchema);

// The active schema declares NO unique index on StudentFee.
// Drop any leftover unique index created by an older schema version.
async function dropStaleUniqueIndexes() {
  try {
    const indexes = await StudentFee.collection.indexes();
    for (const idx of indexes) {
      if (idx.unique && idx.name !== '_id_') {
        await StudentFee.collection.dropIndex(idx.name);
        console.log(`[StudentFee] Dropped stale unique index: ${idx.name}`);
      }
    }
  } catch (err) {
    // NamespaceNotFound = collection doesn't exist yet, nothing to clean.
    if (err.codeName !== 'NamespaceNotFound' && err.code !== 26) {
      console.error('[StudentFee] Index cleanup failed:', err.message);
    }
  }
}

if (mongoose.connection.readyState === 1) {
  dropStaleUniqueIndexes();
} else {
  mongoose.connection.once('open', dropStaleUniqueIndexes);
}

module.exports = StudentFee;