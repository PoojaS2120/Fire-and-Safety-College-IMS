
// const mongoose = require('mongoose');
// const Student = require('../../students/models/Student');
// const feeService = require('../services/feeService');
// const StudentFee = require('../models/StudentFee');
// const Payment = require('../models/Payment');
// const notificationService = require('../../notifications/services/notificationService');

// // ==========================================================
// // 1. GENERATE LEDGER (Staff only)
// // ==========================================================
// exports.generateLedger = async (req, res, next) => {
//   try {
//     // ✅ ADD customPlan HERE
//     const { studentId, courseId, customPlan } = req.body;

//     if (!studentId || !courseId) {
//       return res.status(400).json({
//         success: false,
//         message: 'studentId and courseId are required',
//       });
//     }

//     const result = await feeService.generateFeeLedger(
//       studentId,
//       courseId,
//       req.user.id,
//       req.ip,
//       customPlan       // ✅ Now it works
//     );

//     return res.status(201).json({
//       success: true,
//       message: 'Fee ledger generated',
//       data: result,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 2. FEE SUMMARY
// // ==========================================================
// exports.getSummary = async (req, res, next) => {
//   try {
//     let studentId = req.params.studentId;

//     if (req.user.role === 'student') {
//       const student = await Student.findOne({
//         user_id: req.user.id,
//       });

//       if (!student) {
//         return res.status(404).json({
//           success: false,
//           message: 'Student profile not found',
//         });
//       }

//       if (studentId && student._id.toString() !== studentId) {
//         return res.status(403).json({
//           success: false,
//           message: 'You are not authorized to access this fee summary',
//         });
//       }

//       studentId = student._id;
//     }

//     if (!studentId) {
//       return res.status(400).json({
//         success: false,
//         message: 'studentId is required',
//       });
//     }

//     const result = await feeService.getFeeSummary(studentId);

//     return res.status(200).json({
//       success: true,
//       data: result,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 3. CHECK ELIGIBILITY
// // ==========================================================
// exports.checkEligibility = async (req, res, next) => {
//   try {
//     let studentId = req.params.studentId;

//     if (req.user.role === 'student') {
//       const student = await Student.findOne({
//         user_id: req.user.id,
//       });

//       if (!student) {
//         return res.status(404).json({
//           success: false,
//           message: 'Student profile not found',
//         });
//       }

//       if (studentId && student._id.toString() !== studentId) {
//         return res.status(403).json({
//           success: false,
//           message:
//             "You are not authorized to check another student's eligibility",
//         });
//       }

//       studentId = student._id;
//     }

//     if (!studentId) {
//       return res.status(400).json({
//         success: false,
//         message: 'studentId is required',
//       });
//     }

//     const result = await feeService.checkExamEligibility(studentId);

//     return res.status(200).json({
//       success: true,
//       data: result,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 4. RECORD PAYMENT (Staff only)
// // ==========================================================

// const money = (n) =>
//   `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// const dayText = (d) =>
//   new Date(d).toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric',
//     timeZone: 'Asia/Kolkata',
//   });

// const studentUserId = async (studentId) =>
//   (await Student.findById(studentId).select('user_id').lean())?.user_id;

// // Only the fields the student APK is allowed to show.
// const toStudentPayment = (p) => ({
//   _id: p._id,
//   payment_id: p._id,
//   amount: Math.round((p.amount + (p.surcharge_amount || 0)) * 100) / 100,
//   payment_date: p.payment_date,
//   balance_after: p.balance_after ?? null,
// });

// // POST /fees/reminders/send
// // { "studentIds": [...], "message": "optional" }  or  { "all": true, "overdueOnly": true }
// exports.sendFeeReminders = async (req, res, next) => {
//   try {
//     const { studentIds, all, overdueOnly, message } = req.body || {};

//     if (all !== true) {
//       if (
//         !Array.isArray(studentIds) ||
//         !studentIds.length ||
//         !studentIds.every((id) => mongoose.Types.ObjectId.isValid(id))
//       ) {
//         return res.status(400).json({
//           success: false,
//           message: 'Send studentIds (a list of student IDs) or all: true',
//         });
//       }
//     }
//     if (message !== undefined && (typeof message !== 'string' || message.length > 300)) {
//       return res.status(400).json({ success: false, message: 'message must be text up to 300 characters' });
//     }

//     const wanted = all === true ? null : new Set(studentIds.map(String));
//     const rows = (
//       await feeService.getFeeReminders({ overdueOnly: overdueOnly ? 'true' : undefined })
//     ).filter((r) => !wanted || wanted.has(String(r.id)));

//     const students = await Student.find({ _id: { $in: rows.map((r) => r.id) } })
//       .select('user_id')
//       .lean();
//     const userOf = new Map(students.map((s) => [String(s._id), s.user_id]));

//     const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
//     const out = { requested: wanted ? wanted.size : rows.length, sent: 0, already_reminded: 0, no_app_account: 0 };

//     for (const r of rows) {
//       const userId = userOf.get(String(r.id));
//       if (!userId) {
//         out.no_app_account += 1;
//         continue;
//       }
//       const due = overdueOnly ? r.overdue : r.pending;
//       const sent = await notificationService.sendToUser(userId, {
//         title: 'Fee reminder',
//         message:
//           message?.trim() ||
//           `You have ${money(due)} pending fees. Please pay at the college office.`,
//         type: 'fee',
//         action_url: '/fees',
//         dedupe_key: `fee-reminder:${today}`,
//       });
//       if (sent) out.sent += 1;
//       else out.already_reminded += 1;
//     }

//     return res.status(200).json({ success: true, data: out });
//   } catch (err) {
//     next(err);
//   }
// };

// exports.getFeeReminders = async (req, res, next) => {
//   try {
//     const data = await feeService.getFeeReminders(req.query);
//     return res.status(200).json({ success: true, data });
//   } catch (err) {
//     next(err);
//   }
// };

// // PUT /reminders/:studentId/remark  { remark }  - an empty remark clears it
// exports.updateFeeRemark = async (req, res, next) => {
//   try {
//     const { studentId } = req.params;
//     const { remark } = req.body || {};
//     if (!mongoose.Types.ObjectId.isValid(studentId)) {
//       return res.status(400).json({ success: false, message: 'Invalid studentId' });
//     }
//     if (typeof remark !== 'string' || remark.trim().length > 500) {
//       return res.status(400).json({ success: false, message: 'remark must be text up to 500 characters' });
//     }
//     // Saved on all fee rows of the student; updatedAt of the fees is left unchanged.
//     const result = await StudentFee.updateMany(
//       { student_id: studentId },
//       { $set: { fee_remark: remark.trim(), fee_remark_at: new Date() } },
//       { timestamps: false }
//     );
//     if (!result.matchedCount) {
//       return res.status(404).json({ success: false, message: 'No fees found for this student' });
//     }
//     return res.status(200).json({ success: true, data: { studentId, remark: remark.trim() } });
//   } catch (err) {
//     next(err);
//   }
// };

// // GET /reminders/remarks?studentIds=id1,id2  ->  { id1: 'remark' }
// exports.getFeeRemarks = async (req, res, next) => {
//   try {
//     const ids = String(req.query.studentIds || '').split(',').filter(Boolean);
//     if (!ids.length || ids.length > 100 || !ids.every((id) => mongoose.Types.ObjectId.isValid(id))) {
//       return res.status(400).json({ success: false, message: 'Send 1 to 100 studentIds, separated by commas' });
//     }
//     const rows = await StudentFee.find({ student_id: { $in: ids }, fee_remark_at: { $ne: null } })
//       .select('student_id +fee_remark +fee_remark_at')
//       .sort({ fee_remark_at: 1 })
//       .lean();
//     const data = {};
//     for (const r of rows) data[r.student_id] = r.fee_remark; // the newest one wins
//     return res.status(200).json({ success: true, data });
//   } catch (err) {
//     next(err);
//   }
// };

// exports.recordPayment = async (req, res, next) => {
//   try {
//     const {
//       studentId,
//       amount,
//       mode,
//       reference_no,
//       payment_date,
//       fee_component_id,
//     } = req.body;

//     if (!studentId || amount === undefined || !mode) {
//       return res.status(400).json({
//         success: false,
//         message: 'studentId, amount and mode are required',
//       });
//     }

//     if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
//       return res.status(400).json({
//         success: false,
//         message: 'Amount must be a valid number greater than zero',
//       });
//     }

//     if (!mongoose.Types.ObjectId.isValid(studentId)) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid student ID',
//       });
//     }

//     if (
//       fee_component_id &&
//       !mongoose.Types.ObjectId.isValid(fee_component_id)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: 'Invalid fee component ID',
//       });
//     }

//     const payment = await feeService.recordPayment(
//       studentId,
//       amount,
//       mode,
//       reference_no,
//       req.user.id,
//       payment_date || new Date(),
//       req.ip,
//       fee_component_id || null
//     );

//     // Tell the student: amount, date and balance only.
//     const paid = payment?.payment;
//     if (paid) {
//       await notificationService.sendToUser(await studentUserId(studentId), {
//         title: 'Payment received',
//         message:
//           `Payment of ${money(paid.amount + (paid.surcharge_amount || 0))} received on ${dayText(paid.payment_date)}.` +
//           (paid.balance_after != null ? ` Balance: ${money(paid.balance_after)}.` : ''),
//         type: 'fee',
//         action_url: '/fees',
//         reference_id: paid._id,
//       });
//     }

//     return res.status(201).json({
//       success: true,
//       message: 'Payment recorded successfully',
//       data: payment,
//     });
//   } catch (err) {
//     next(err);
//   }
// };


// // ==========================================================
// // 5. GET PAYMENT RECEIPT (JSON)
// // ==========================================================
// exports.getReceipt = async (req, res, next) => {
//   try {
//     const { paymentId } = req.params;

//     // Verify that the payment exists before fetching receipt data.
//     const payment = await Payment.findById(paymentId);

//     if (!payment) {
//       return res.status(404).json({
//         success: false,
//         message: 'Payment not found',
//       });
//     }

//     // Students can access only their own payment receipts.
//     if (req.user.role === 'student') {
//       const student = await Student.findOne({
//         user_id: req.user.id,
//       });

//       if (!student) {
//         return res.status(404).json({
//           success: false,
//           message: 'Student profile not found',
//         });
//       }

//       if (
//         payment.student_id.toString() !== student._id.toString()
//       ) {
//         return res.status(403).json({
//           success: false,
//           message: 'You are not authorized to access this receipt',
//         });
//       }
//     }

//     // Reuse existing receipt JSON service.
//     let receipt = await feeService.getReceiptData(paymentId);

//     // APK: students see only amount, date and balance.
//     if (req.user.role === 'student') {
//       if (payment.status !== 'active') {
//         return res.status(404).json({ success: false, message: 'Payment not found' });
//       }
//       receipt = toStudentPayment(payment);
//     }

//     return res.status(200).json({
//       success: true,
//       message: 'Payment receipt fetched successfully',
//       data: receipt,
//     });
//   } catch (err) {
//     next(err);
//   }
// };


// // ==========================================================
// // 6. DOWNLOAD RECEIPT PDF
// // ==========================================================
// exports.downloadReceipt = async (req, res, next) => {
//   try {
//     if (req.user.role === 'student') {
//       return res.status(403).json({
//         success: false,
//         message: 'Receipt download is available from the college office',
//       });
//     }

//     const pdfStream = await feeService.generateReceiptPDF(
//       req.params.paymentId
//     );

//     res.setHeader('Content-Type', 'application/pdf');

//     res.setHeader(
//       'Content-Disposition',
//       `attachment; filename=receipt_${req.params.paymentId}.pdf`
//     );

//     pdfStream.on('error', next);
//     pdfStream.pipe(res);
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 7. LIST PENDING FEES (Staff only)
// // ==========================================================
// exports.getPendingFees = async (req, res, next) => {
//   try {
//     const pending = await feeService.getPendingFeesList();

//     return res.status(200).json({
//       success: true,
//       data: pending,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 8. CANCEL PAYMENT (Super Admin only)
// // ==========================================================
// exports.cancelPayment = async (req, res, next) => {
//   try {
//     const { reason } = req.body;

//     if (!reason || !reason.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: 'Cancel reason is required',
//       });
//     }

//     const cancelled = await Payment.findById(req.params.paymentId)
//       .select('student_id receipt_no')
//       .lean();

//     const result = await feeService.cancelPayment(
//       req.params.paymentId,
//       reason,
//       req.user.id,
//       req.ip
//     );

//     if (cancelled) {
//       await notificationService.sendToUser(await studentUserId(cancelled.student_id), {
//         title: 'Payment cancelled',
//         message: `Payment ${cancelled.receipt_no} was cancelled. Please contact the college office.`,
//         type: 'fee',
//         action_url: '/fees',
//         reference_id: cancelled._id,
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: result.message,
//       data: result,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 9. STUDENT APP: GET OWN FEES
// // ==========================================================
// exports.getMyFees = async (req, res, next) => {
//   try {
//     const student = await Student.findOne({
//       user_id: req.user.id,
//     });

//     if (!student) {
//       return res.status(404).json({
//         success: false,
//         message: 'Student profile not found',
//       });
//     }

//     const summary = await feeService.getFeeSummary(student._id);

//     return res.status(200).json({
//       success: true,
//       data: summary,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 10. STUDENT APP: GET OWN PAYMENTS
// // ==========================================================
// exports.getMyPayments = async (req, res, next) => {
//   try {
//     const student = await Student.findOne({
//       user_id: req.user.id,
//     });

//     if (!student) {
//       return res.status(404).json({
//         success: false,
//         message: 'Student profile not found',
//       });
//     }

//     const payments = await Payment.find({
//       student_id: student._id,
//       status: 'active',
//     }).sort({
//       createdAt: -1,
//     });

//     return res.status(200).json({
//       success: true,
//       data: payments.map(toStudentPayment),
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 11. EDIT FEE LEDGER (Staff only)
// // ==========================================================
// exports.updateFee = async (req, res, next) => {
//   try {
//     const { feeId } = req.params;

//     // ✅ ADDED: accept the new editable fields
//     const {
//       amount_due,
//       due_date,
//       required_for_exam,
//       fee_name,
//       original_amount,
//       concession_amount,
//       concession_reason,
//       concession_id,
//     } = req.body;

//     if (
//       amount_due === undefined &&
//       due_date === undefined &&
//       required_for_exam === undefined &&
//       fee_name === undefined &&
//       original_amount === undefined &&
//       concession_amount === undefined &&
//       concession_reason === undefined &&
//       concession_id === undefined
//     ) {
//       return res.status(400).json({
//         success: false,
//         message:
//           'At least one field to update is required (amount_due, due_date, required_for_exam, fee_name, original_amount, concession_amount, concession_reason, or concession_id)',
//       });
//     }

//     const updatedFee = await feeService.updateFeeLedger(
//       feeId,
//       {
//         amount_due,
//         due_date,
//         required_for_exam,
//         fee_name,
//         original_amount,
//         concession_amount,
//         concession_reason,
//         concession_id,
//       },
//       req.user.id,
//       req.ip
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Fee record updated successfully',
//       data: updatedFee,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// // ==========================================================
// // 12. PAYMENT HISTORY OF ONE STUDENT (Staff only)
// //     GET /fees/payments/student/:studentId
// //     Includes cancelled payments (status = 'cancelled')
// // ==========================================================
// exports.getStudentPayments = async (req, res, next) => {
//   try {
//     const { studentId } = req.params;
//     if (!mongoose.Types.ObjectId.isValid(studentId)) {
//       return res.status(400).json({ success: false, message: 'Invalid student ID' });
//     }

//     // the screens may send the student record id or the login (user) id
//     let student = await Student.findById(studentId).select('_id');
//     if (!student) student = await Student.findOne({ user_id: studentId }).select('_id');
//     if (!student) {
//       return res.status(404).json({ success: false, message: 'Student not found' });
//     }

//     const payments = await Payment.find({ student_id: student._id })
//       .populate('created_by', 'name')
//       .populate('cancelled_by', 'name')
//       .sort({ payment_date: -1, createdAt: -1 });

//     return res.status(200).json({ success: true, data: payments });
//   } catch (err) {
//     next(err);
//   }
// };
// // ==========================================================
// // EDIT STUDENT TOTAL FEE (Super Admin only)
// // PUT /fees/student/:studentId/total-fee
// // ==========================================================
// exports.updateStudentTotalFee = async (req, res, next) => {
//   try {
//     const { studentId } = req.params;
//     const { total_fee, reason } = req.body;

//     if (total_fee === undefined || total_fee === null || total_fee === '') {
//       return res.status(400).json({ success: false, message: 'total_fee is required' });
//     }
//     if (typeof reason !== 'string' || !reason.trim()) {
//       return res.status(400).json({ success: false, message: 'Reason for change is required' });
//     }

//     const data = await feeService.updateStudentTotalFee(
//       studentId,
//       total_fee,
//       reason.trim(),
//       req.user.id,
//       req.ip
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Total fee updated successfully',
//       data,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

const mongoose = require('mongoose');
const Student = require('../../students/models/Student');
const feeService = require('../services/feeService');
const StudentFee = require('../models/StudentFee');
const Payment = require('../models/Payment');
const notificationService = require('../../notifications/services/notificationService');

// ==========================================================
// 1. GENERATE LEDGER (Staff only)
// ==========================================================
exports.generateLedger = async (req, res, next) => {
  try {
    // ✅ ADD customPlan HERE
    const { studentId, courseId, customPlan } = req.body;

    if (!studentId || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'studentId and courseId are required',
      });
    }

    const result = await feeService.generateFeeLedger(
      studentId,
      courseId,
      req.user.id,
      req.ip,
      customPlan       // ✅ Now it works
    );

    return res.status(201).json({
      success: true,
      message: 'Fee ledger generated',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 2. FEE SUMMARY
// ==========================================================
exports.getSummary = async (req, res, next) => {
  try {
    let studentId = req.params.studentId;

    if (req.user.role === 'student') {
      const student = await Student.findOne({
        user_id: req.user.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student profile not found',
        });
      }

      if (studentId && student._id.toString() !== studentId) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this fee summary',
        });
      }

      studentId = student._id;
    }

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'studentId is required',
      });
    }

    const result = await feeService.getFeeSummary(studentId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 3. CHECK ELIGIBILITY
// ==========================================================
exports.checkEligibility = async (req, res, next) => {
  try {
    let studentId = req.params.studentId;

    if (req.user.role === 'student') {
      const student = await Student.findOne({
        user_id: req.user.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student profile not found',
        });
      }

      if (studentId && student._id.toString() !== studentId) {
        return res.status(403).json({
          success: false,
          message:
            "You are not authorized to check another student's eligibility",
        });
      }

      studentId = student._id;
    }

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'studentId is required',
      });
    }

    const result = await feeService.checkExamEligibility(studentId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 4. RECORD PAYMENT (Staff only)
// ==========================================================

const money = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const dayText = (d) =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

const studentUserId = async (studentId) =>
  (await Student.findById(studentId).select('user_id').lean())?.user_id;

// Only the fields the student APK is allowed to show.
// Student app payment: amount, date and balance only.
//   payment_id : the receipt number (RCPT-2026-00001), not the database id
//   amount     : everything the student paid, including the 2% credit card charge
//   _id        : kept only for the payment list, so the app can open a payment
const toStudentPayment = (p) => ({
  _id: p._id,
  payment_id: p.receipt_no || p._id,
  amount: Math.round((p.total_amount ?? (p.amount + (p.surcharge_amount || 0))) * 100) / 100,
  payment_date: p.payment_date,
  balance_after: p.balance_after ?? null,
});

// POST /fees/reminders/send
// { "studentIds": [...], "message": "optional" }  or  { "all": true, "overdueOnly": true }
exports.sendFeeReminders = async (req, res, next) => {
  try {
    const { studentIds, all, overdueOnly, message } = req.body || {};

    if (all !== true) {
      if (
        !Array.isArray(studentIds) ||
        !studentIds.length ||
        !studentIds.every((id) => mongoose.Types.ObjectId.isValid(id))
      ) {
        return res.status(400).json({
          success: false,
          message: 'Send studentIds (a list of student IDs) or all: true',
        });
      }
    }
    if (message !== undefined && (typeof message !== 'string' || message.length > 300)) {
      return res.status(400).json({ success: false, message: 'message must be text up to 300 characters' });
    }

    const wanted = all === true ? null : new Set(studentIds.map(String));
    const rows = (
      await feeService.getFeeReminders({ overdueOnly: overdueOnly ? 'true' : undefined })
    ).filter((r) => !wanted || wanted.has(String(r.id)));

    const students = await Student.find({ _id: { $in: rows.map((r) => r.id) } })
      .select('user_id')
      .lean();
    const userOf = new Map(students.map((s) => [String(s._id), s.user_id]));

    const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const out = { requested: wanted ? wanted.size : rows.length, sent: 0, already_reminded: 0, no_app_account: 0 };

    for (const r of rows) {
      const userId = userOf.get(String(r.id));
      if (!userId) {
        out.no_app_account += 1;
        continue;
      }
      const due = overdueOnly ? r.overdue : r.pending;
      const sent = await notificationService.sendToUser(userId, {
        title: 'Fee reminder',
        message:
          message?.trim() ||
          `You have ${money(due)} pending fees. Please pay at the college office.`,
        type: 'fee',
        action_url: '/fees',
        dedupe_key: `fee-reminder:${today}`,
      });
      if (sent) out.sent += 1;
      else out.already_reminded += 1;
    }

    return res.status(200).json({ success: true, data: out });
  } catch (err) {
    next(err);
  }
};

exports.getFeeReminders = async (req, res, next) => {
  try {
    const data = await feeService.getFeeReminders(req.query);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

// PUT /reminders/:studentId/remark  { remark }  - an empty remark clears it
exports.updateFeeRemark = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { remark } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid studentId' });
    }
    if (typeof remark !== 'string' || remark.trim().length > 500) {
      return res.status(400).json({ success: false, message: 'remark must be text up to 500 characters' });
    }
    // Saved on all fee rows of the student; updatedAt of the fees is left unchanged.
    const result = await StudentFee.updateMany(
      { student_id: studentId },
      { $set: { fee_remark: remark.trim(), fee_remark_at: new Date() } },
      { timestamps: false }
    );
    if (!result.matchedCount) {
      return res.status(404).json({ success: false, message: 'No fees found for this student' });
    }
    return res.status(200).json({ success: true, data: { studentId, remark: remark.trim() } });
  } catch (err) {
    next(err);
  }
};

// GET /reminders/remarks?studentIds=id1,id2  ->  { id1: 'remark' }
exports.getFeeRemarks = async (req, res, next) => {
  try {
    const ids = String(req.query.studentIds || '').split(',').filter(Boolean);
    if (!ids.length || ids.length > 100 || !ids.every((id) => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ success: false, message: 'Send 1 to 100 studentIds, separated by commas' });
    }
    const rows = await StudentFee.find({ student_id: { $in: ids }, fee_remark_at: { $ne: null } })
      .select('student_id +fee_remark +fee_remark_at')
      .sort({ fee_remark_at: 1 })
      .lean();
    const data = {};
    for (const r of rows) data[r.student_id] = r.fee_remark; // the newest one wins
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.recordPayment = async (req, res, next) => {
  try {
    const {
      studentId,
      amount,
      mode,
      reference_no,
      payment_date,
      fee_component_id,
    } = req.body;

    if (!studentId || amount === undefined || !mode) {
      return res.status(400).json({
        success: false,
        message: 'studentId, amount and mode are required',
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a valid number greater than zero',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID',
      });
    }

    if (
      fee_component_id &&
      !mongoose.Types.ObjectId.isValid(fee_component_id)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid fee component ID',
      });
    }

    const payment = await feeService.recordPayment(
      studentId,
      amount,
      mode,
      reference_no,
      req.user.id,
      payment_date || new Date(),
      req.ip,
      fee_component_id || null
    );

    // Tell the student: amount, date and balance only.
    const paid = payment?.payment;
    if (paid) {
      await notificationService.sendToUser(await studentUserId(studentId), {
        title: 'Payment received',
        message:
          `Payment of ${money(paid.total_amount ?? (paid.amount + (paid.surcharge_amount || 0)))} received on ${dayText(paid.payment_date)}.` +
          (paid.balance_after != null ? ` Balance: ${money(paid.balance_after)}.` : ''),
        type: 'fee',
        action_url: '/fees',
        reference_id: paid._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: payment,
    });
  } catch (err) {
    next(err);
  }
};


// ==========================================================
// 5. GET PAYMENT RECEIPT (JSON)
// ==========================================================
exports.getReceipt = async (req, res, next) => {
  try {
    const { paymentId } = req.params;

    // Verify that the payment exists before fetching receipt data.
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    // Students can access only their own payment receipts.
    if (req.user.role === 'student') {
      const student = await Student.findOne({
        user_id: req.user.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student profile not found',
        });
      }

      if (
        payment.student_id.toString() !== student._id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this receipt',
        });
      }
    }

    // Reuse existing receipt JSON service.
    let receipt = await feeService.getReceiptData(paymentId);

    // APK: students see only amount, date and balance.
    if (req.user.role === 'student') {
      if (payment.status !== 'active') {
        return res.status(404).json({ success: false, message: 'Payment not found' });
      }
      // receipt screen / download: exactly payment_id, amount, payment_date, balance_after
      const { _id, ...appReceipt } = toStudentPayment(payment);
      receipt = appReceipt;
    }

    return res.status(200).json({
      success: true,
      message: 'Payment receipt fetched successfully',
      data: receipt,
    });
  } catch (err) {
    next(err);
  }
};


// ==========================================================
// 6. DOWNLOAD RECEIPT PDF
// ==========================================================
exports.downloadReceipt = async (req, res, next) => {
  try {
    if (req.user.role === 'student') {
      return res.status(403).json({
        success: false,
        message: 'Receipt download is available from the college office',
      });
    }

    const pdfStream = await feeService.generateReceiptPDF(
      req.params.paymentId
    );

    res.setHeader('Content-Type', 'application/pdf');

    res.setHeader(
      'Content-Disposition',
      `attachment; filename=receipt_${req.params.paymentId}.pdf`
    );

    pdfStream.on('error', next);
    pdfStream.pipe(res);
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 7. LIST PENDING FEES (Staff only)
// ==========================================================
exports.getPendingFees = async (req, res, next) => {
  try {
    const pending = await feeService.getPendingFeesList();

    return res.status(200).json({
      success: true,
      data: pending,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 8. CANCEL PAYMENT (Super Admin only)
// ==========================================================
exports.cancelPayment = async (req, res, next) => {
  try {
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Cancel reason is required',
      });
    }

    const cancelled = await Payment.findById(req.params.paymentId)
      .select('student_id receipt_no')
      .lean();

    const result = await feeService.cancelPayment(
      req.params.paymentId,
      reason,
      req.user.id,
      req.ip
    );

    if (cancelled) {
      await notificationService.sendToUser(await studentUserId(cancelled.student_id), {
        title: 'Payment cancelled',
        message: `Payment ${cancelled.receipt_no} was cancelled. Please contact the college office.`,
        type: 'fee',
        action_url: '/fees',
        reference_id: cancelled._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 9. STUDENT APP: GET OWN FEES
// ==========================================================
exports.getMyFees = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      user_id: req.user.id,
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found',
      });
    }

    const summary = await feeService.getFeeSummary(student._id);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 10. STUDENT APP: GET OWN PAYMENTS
// ==========================================================
exports.getMyPayments = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      user_id: req.user.id,
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found',
      });
    }

    const payments = await Payment.find({
      student_id: student._id,
      status: 'active',
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      data: payments.map(toStudentPayment),
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 11. EDIT FEE LEDGER (Staff only)
// ==========================================================
exports.updateFee = async (req, res, next) => {
  try {
    const { feeId } = req.params;

    // ✅ ADDED: accept the new editable fields
    const {
      amount_due,
      due_date,
      required_for_exam,
      fee_name,
      original_amount,
      concession_amount,
      concession_reason,
      concession_id,
    } = req.body;

    if (
      amount_due === undefined &&
      due_date === undefined &&
      required_for_exam === undefined &&
      fee_name === undefined &&
      original_amount === undefined &&
      concession_amount === undefined &&
      concession_reason === undefined &&
      concession_id === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          'At least one field to update is required (amount_due, due_date, required_for_exam, fee_name, original_amount, concession_amount, concession_reason, or concession_id)',
      });
    }

    const updatedFee = await feeService.updateFeeLedger(
      feeId,
      {
        amount_due,
        due_date,
        required_for_exam,
        fee_name,
        original_amount,
        concession_amount,
        concession_reason,
        concession_id,
      },
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: 'Fee record updated successfully',
      data: updatedFee,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================================
// 12. PAYMENT HISTORY OF ONE STUDENT (Staff only)
//     GET /fees/payments/student/:studentId
//     Includes cancelled payments (status = 'cancelled')
// ==========================================================
exports.getStudentPayments = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID' });
    }

    // the screens may send the student record id or the login (user) id
    let student = await Student.findById(studentId).select('_id');
    if (!student) student = await Student.findOne({ user_id: studentId }).select('_id');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const payments = await Payment.find({ student_id: student._id })
      .populate('created_by', 'name')
      .populate('cancelled_by', 'name')
      .sort({ payment_date: -1, createdAt: -1 });

    return res.status(200).json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
};
// ==========================================================
// EDIT STUDENT TOTAL FEE (Super Admin only)
// PUT /fees/student/:studentId/total-fee
// ==========================================================
exports.updateStudentTotalFee = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { total_fee, reason } = req.body;

    if (total_fee === undefined || total_fee === null || total_fee === '') {
      return res.status(400).json({ success: false, message: 'total_fee is required' });
    }
    if (typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Reason for change is required' });
    }

    const data = await feeService.updateStudentTotalFee(
      studentId,
      total_fee,
      reason.trim(),
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: 'Total fee updated successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
};