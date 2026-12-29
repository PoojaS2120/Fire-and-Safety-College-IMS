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
// GET /ledger-students  - students for the Fee Ledger tab, with whether their ledger exists
// ?search=&courseId=&status=generated|not_generated&page=1&limit=20
exports.getLedgerStudents = async (req, res, next) => {
  try {
    const { search, courseId, status } = req.query;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    // only students who have a course; those who left are not billed
    const match = { course_id: { $ne: null }, status: { $nin: ['left', 'tc_issued', 'deactive'] } };
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ success: false, message: 'Invalid courseId' });
      }
      match.course_id = new mongoose.Types.ObjectId(courseId);
    }
    if (search) {
      const term = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      match.$or = ['full_name', 'student_id', 'phone'].map((f) => ({ [f]: { $regex: term, $options: 'i' } }));
    }

    const pipeline = [
      { $match: match },
      { $lookup: { from: StudentFee.collection.name, localField: '_id', foreignField: 'student_id', as: 'fees' } },
      // only the fee rows of the student's current course count
      {
        $addFields: {
          fees: { $filter: { input: '$fees', as: 'f', cond: { $eq: ['$$f.course_id', '$course_id'] } } },
        },
      },
      { $addFields: { ledger_generated: { $gt: [{ $size: '$fees' }, 0] } } },
    ];
    if (status === 'generated') pipeline.push({ $match: { ledger_generated: true } });
    if (status === 'not_generated') pipeline.push({ $match: { ledger_generated: false } });

    pipeline.push({
      $facet: {
        count: [{ $count: 'total' }],
        items: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $lookup: { from: 'courses', localField: 'course_id', foreignField: '_id', as: 'course' } },
          {
            $project: {
              student_id: 1,
              full_name: 1,
              phone: 1,
              course_id: 1,
              course_name: { $arrayElemAt: ['$course.name', 0] },
              ledger_generated: 1,
              total_due: { $sum: '$fees.amount_due' },
              total_paid: { $sum: '$fees.amount_paid' },
            },
          },
        ],
      },
    });

    const [result] = await Student.aggregate(pipeline);
    const items = result.items.map((s) => ({
      ...s,
      pending: Math.round((s.total_due - s.total_paid) * 100) / 100,
    }));
    return res.status(200).json({
      success: true,
      data: { items, total: result.count[0]?.total || 0, page, limit },
    });
  } catch (err) {
    next(err);
  }
};

// GET /:studentId/ledger  - one student's statement: fees charged (debit), money received (credit), balance
exports.getStudentLedger = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ success: false, message: 'Invalid studentId' });
    }
    const [student, fees, payments] = await Promise.all([
      Student.findById(studentId)
        .select('student_id full_name phone address course_id')
        .populate('course_id', 'name')
        .lean(),
      StudentFee.find({ student_id: studentId }).sort({ installment_number: 1 }).lean(),
      Payment.find({ student_id: studentId, status: 'active' }).lean(), // cancelled receipts are left out
    ]);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    // all sums are done in paise, so there are no decimal errors
    const paise = (n) => Math.round(Number(n || 0) * 100);
    const money = (p) => p / 100;
    const modes = { cash: 'Cash', upi: 'UPI', card: 'Card', bank: 'Bank', cheque: 'Cheque' };

    const charges = fees.map((f) => {
      let description = f.fee_name;
      if (f.total_installments > 1) {
        description += ` - installment ${f.installment_number} of ${f.total_installments}`;
      }
      if (f.concession_amount > 0) {
        description += ` (fee ${f.original_amount}, concession ${f.concession_amount})`;
      }
      return {
        type: 'charge', date: f.createdAt, due_date: f.due_date, description,
        receipt_no: '', debit: paise(f.amount_due), credit: 0,
      };
    });
    const receipts = payments.map((p) => {
      let description = `Payment received from ${student.full_name} via ${modes[p.mode] || p.mode}`;
      if (p.reference_no) description += `, Ref: ${p.reference_no}`;
      if (p.card_charge > 0) description += ` (card charge ${p.card_charge} extra)`;
      return {
        type: 'payment', date: p.payment_date, due_date: null, description,
        receipt_no: p.receipt_no, debit: 0, credit: paise(p.amount),
      };
    });

    // oldest first; on the same day the fee comes before the payment
    const day = (d) => new Date(new Date(d).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const rows = [...charges, ...receipts].sort(
      (a, b) =>
        day(a.date).localeCompare(day(b.date)) ||
        (a.type === b.type ? new Date(a.date) - new Date(b.date) : a.type === 'charge' ? -1 : 1)
    );

    let balance = 0;
    const entries = rows.map((r) => {
      balance += r.debit - r.credit;
      return { ...r, debit: money(r.debit), credit: money(r.credit), balance: money(balance) };
    });

    const totalDebit = charges.reduce((s, r) => s + r.debit, 0);
    const totalCredit = receipts.reduce((s, r) => s + r.credit, 0);
    const paidInFees = fees.reduce((s, f) => s + paise(f.amount_paid), 0);

    return res.status(200).json({
      success: true,
      data: {
        ledger_date: new Date(),
        student: {
          _id: student._id,
          student_id: student.student_id,
          full_name: student.full_name,
          phone: student.phone,
          address: student.address,
          course_name: student.course_id?.name || '',
        },
        entries,
        total_debit: money(totalDebit),
        total_credit: money(totalCredit),
        balance: money(totalDebit - totalCredit), // above 0: pending, below 0: paid in advance
        // false if the paid amount on the fee records differs from the receipts
        matches_fee_records: paidInFees === totalCredit,
        paid_in_fee_records: money(paidInFees),
      },
    });
  } catch (err) {
    next(err);
  }
};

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