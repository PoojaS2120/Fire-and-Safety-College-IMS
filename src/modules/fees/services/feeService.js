
// const mongoose = require('mongoose');
// const { isTuition, limitToTuition } = require('../models/ConcessionMaster');
// const Student = require('../../students/models/Student');
// const PaymentAllocation = require('../models/PaymentAllocation');
// const auditService = require('../../audit/services/auditService');
// const StudentFee = require('../models/StudentFee');
// const FeeComponent = require('../../courses/models/FeeComponent');
// const Course = require('../../courses/models/Course');
// const totalPlanService = require('../../courses/services/totalPlanService');
// const Payment = require('../models/Payment');
// const Sequence = require('../../courses/models/Sequence');
// const ConcessionMaster = require('../models/ConcessionMaster'); // ✅ ADDED
// const PDFDocument = require('pdfkit');

// const numberToWords = (num) => {
//   const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
//     'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
//   const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
//   const words = (n) => {
//     if (n < 20) return ones[n];
//     if (n < 100) return `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim();
//     if (n < 1000) return `${ones[Math.floor(n / 100)]} Hundred ${words(n % 100)}`.trim();
//     if (n < 100000) return `${words(Math.floor(n / 1000))} Thousand ${words(n % 1000)}`.trim();
//     if (n < 10000000) return `${words(Math.floor(n / 100000))} Lakh ${words(n % 100000)}`.trim();
//     return `${words(Math.floor(n / 10000000))} Crore ${words(n % 10000000)}`.trim();
//   };
//   const total = Math.round(Number(num || 0) * 100);
//   const rupees = Math.floor(total / 100);
//   const paise = total % 100;
//   return `Rupees ${words(rupees) || 'Zero'}${paise ? ` and ${words(paise)} Paise` : ''} Only`;
// };

// // ================= 1. FEE LEDGER =================
// exports.generateFeeLedger = async (studentId, courseId, adminId = null, ip = null, customPlan = null) => {
//   // ── 1. Load student ──
//   const student = await Student.findById(studentId).select(
//     'chosen_installment_plan_id chosen_installment_plan_name payment_plan concession_id lifecycle_stage stage_status'
//   );

//   if (!student) {
//     throw { statusCode: 404, message: 'Student not found' };
//   }

//   // 🚨 FIX: Auto-move to Fees stage so the API doesn't block the request
//   if (student.lifecycle_stage !== 'fees') {
//     student.lifecycle_stage = 'fees';
//     student.stage_status = 'in_progress';
//     await student.save();
//   }

//   // ── 2. Load course fee components ──
//   const components = await FeeComponent.find({
//     course_id: courseId,
//     status: 'active',
//   });

//   if (!components.length) {
//     throw {
//       statusCode: 400,
//       message: 'No active fee components found for this course',
//     };
//   }

//   // ── 3. Load student's concession (if any) ──
//   let concession = null;
//   if (student.concession_id) {
//     concession = await ConcessionMaster.findById(student.concession_id).lean();
//     concession = limitToTuition(concession, components);
//   }

//   // ── 4. Find which (component, installment) pairs already exist ──
//   const existing = await StudentFee.find({
//     student_id: studentId,
//     course_id: courseId,
//   }).select('fee_component_id installment_number').lean();

//   const existingKeys = new Set(
//     existing.map((f) => `${f.fee_component_id.toString()}_${f.installment_number}`)
//   );

//   // ── 5. Build the rows to add ──
//   const round2 = (n) => Math.round(n * 100) / 100;
//   const today = new Date();
//   const newEntries = [];

//   const computeConcessionAmount = (base, con, compId) => {
//     if (!con) return 0;
//     const applies =
//       con.applicable_to === 'all_fees' ||
//       (Array.isArray(con.specific_fee_ids) &&
//         con.specific_fee_ids.some((id) => String(id) === String(compId)));
//     if (!applies) return 0;
//     return con.type === 'percentage'
//       ? round2((base * con.value) / 100)
//       : round2(Math.min(con.value, base));
//   };

//   // 🚨 NEW LOGIC: Check if the frontend sent a custom plan from the modal
//   if (customPlan && Array.isArray(customPlan) && customPlan.length > 0) {

//     // Calculate totals to distribute proportionally across multiple fee components
//     const totalCustomAmount = customPlan.reduce((sum, inst) => sum + Number(inst.amount), 0);
//     const totalComponentAmount = components.reduce((sum, c) => sum + Number(c.one_time_amount), 0) || 1;

//     for (const comp of components) {
//       const ratio = Number(comp.one_time_amount) / totalComponentAmount;

//       customPlan.forEach((inst, idx) => {
//         const key = `${comp._id}_${idx + 1}`;
//         if (existingKeys.has(key)) return; // Skip if already exists

//         // Calculate this component's share of the custom amount
//         const baseAmountForComp = round2(Number(inst.amount) * ratio);
//         if (baseAmountForComp <= 0) return;

//         const concessionAmount = computeConcessionAmount(baseAmountForComp, concession, comp._id);
//         const netAmount = round2(baseAmountForComp - concessionAmount);

//         // ✅ FIX: Store original_amount and concession_amount on EVERY row
//         newEntries.push({
//           student_id: studentId,
//           course_id: courseId,
//           fee_component_id: comp._id,
//           fee_name: comp.name,
//           original_amount: baseAmountForComp,
//           concession_id: concession ? concession._id : null,
//           concession_amount: concessionAmount,
//           concession_reason: concession ? concession.name : null,
//           amount_due: netAmount,
//           amount_paid: 0,
//           installment_number: idx + 1,
//           total_installments: customPlan.length,
//           due_date: new Date(inst.dueDate),
//           required_for_exam: comp.required_for_exam,
//           status: 'pending',
//         });
//       });
//     }
//   } else {
//     // ── Course-level (total fee) plan chosen at admission ──
//     let coursePlan = null;
//     if (student.payment_plan === 'installments' && student.chosen_installment_plan_id) {
//       const course = await Course.findById(courseId).select('installment_plans').lean();
//       coursePlan = totalPlanService.findCoursePlan(course, student.chosen_installment_plan_id);
//     }

//     if (coursePlan) {
//       const populated = await FeeComponent.find({ course_id: courseId, status: 'active' })
//         .populate('fee_category_id', 'default_payment_rule');
//       const rows = totalPlanService.buildTotalPlanFeeRows({
//         studentId,
//         courseId,
//         components: populated,
//         plan: coursePlan,
//         concession,
//         computeConcession: (base, con, compId) => computeConcessionAmount(base, con, compId),
//         rowStyle: 'per_row',
//         startDate: today,
//       });
//       rows.forEach((row) => {
//         if (!existingKeys.has(`${row.fee_component_id}_${row.installment_number}`)) {
//           newEntries.push(row);
//         }
//       });
//     }

//     // ── FALLBACK: Use system config plan (existing logic) ──
//     for (const comp of coursePlan ? [] : components) {
//       const planMode = student.payment_plan === 'installments' ? 'installments' : 'one_time';

//       if (planMode === 'one_time') {
//         const key = `${comp._id}_1`;
//         if (existingKeys.has(key)) continue;

//         const baseAmount = Number(comp.one_time_amount);
//         const concessionAmount = computeConcessionAmount(baseAmount, concession, comp._id);

//         newEntries.push({
//           student_id: studentId,
//           course_id: courseId,
//           fee_component_id: comp._id,
//           fee_name: comp.name,
//           original_amount: baseAmount,
//           concession_id: concession ? concession._id : null,
//           concession_amount: concessionAmount,
//           concession_reason: concession ? concession.name : null,
//           amount_due: round2(baseAmount - concessionAmount),
//           amount_paid: 0,
//           installment_number: 1,
//           total_installments: 1,
//           due_date: today,
//           required_for_exam: comp.required_for_exam,
//           status: 'pending',
//         });
//         continue;
//       }

//       // System installments
//       const chosenPlanId = student.chosen_installment_plan_id;
//       const plan = (comp.installment_plans || []).find(
//         (p) => String(p._id) === String(chosenPlanId)
//       );
//       if (!plan) continue;

//       const baseTotal = Number(plan.total_amount);
//       const concessionAmount = computeConcessionAmount(baseTotal, concession, comp._id);
//       const netTotal = round2(baseTotal - concessionAmount);

//       const baseAmounts = plan.installment_amounts.map(Number);
//       const baseSum = baseAmounts.reduce((s, a) => s + a, 0);
//       if (baseSum <= 0) continue;

//       const netAmounts = baseAmounts.map((a) => round2((a / baseSum) * netTotal));
//       const netSum = netAmounts.reduce((s, a) => s + a, 0);
//       netAmounts[netAmounts.length - 1] = round2(
//         netAmounts[netAmounts.length - 1] + (netTotal - netSum)
//       );

//       plan.installment_amounts.forEach((_, idx) => {
//         const key = `${comp._id}_${idx + 1}`;
//         if (existingKeys.has(key)) return;

//         const daysOffset = Number(plan.due_days_from_start?.[idx] ?? idx * 30);
//         const dueDate = new Date(today);
//         dueDate.setDate(dueDate.getDate() + daysOffset);

//         // ✅ FIX: Per-row original_amount and concession_amount
//         const grossPerInst = baseAmounts[idx];
//         const concessionPerInst = round2(grossPerInst - netAmounts[idx]);

//         newEntries.push({
//           student_id: studentId,
//           course_id: courseId,
//           fee_component_id: comp._id,
//           fee_name: comp.name,
//           original_amount: grossPerInst,
//           concession_id: concession ? concession._id : null,
//           concession_amount: concessionPerInst,
//           concession_reason: concession ? concession.name : null,
//           amount_due: netAmounts[idx],
//           amount_paid: 0,
//           installment_number: idx + 1,
//           total_installments: plan.number_of_installments,
//           due_date: dueDate,
//           required_for_exam: comp.required_for_exam,
//           status: 'pending',
//         });
//       });
//     }
//   }

//   // ── 6. Insert new rows ──
//   if (newEntries.length > 0) {
//     await StudentFee.insertMany(newEntries);
//   }

//   // ── 7. Return the full ledger ──
//   const result = await StudentFee.find({
//     student_id: studentId,
//     course_id: courseId,
//   }).sort({ fee_component_id: 1, installment_number: 1 });

//   // ── 8. Audit ──
//   if (adminId && newEntries.length > 0) {
//     await auditService.logAction({
//       userId: adminId,
//       action: 'GENERATE_FEE_LEDGER',
//       entity: 'StudentFee',
//       entityId: studentId,
//       oldValues: null,
//       newValues: {
//         student_id: studentId,
//         course_id: courseId,
//         payment_plan: customPlan ? 'custom' : student.payment_plan,
//         generated_count: newEntries.length,
//       },
//       ip,
//     });
//   }

//   return result;
// };

// exports.getFeeSummary = async (studentId) => {
//   const fees = await StudentFee.find({
//     student_id: studentId
//   }).populate('course_id', 'name');

//   if (!fees || fees.length === 0) {
//     throw {
//       statusCode: 404,
//       message: 'No fee records found for this student'
//     };
//   }

//   const totalDue = fees.reduce(
//     (sum, item) => sum + Number(item.amount_due || 0),
//     0
//   );

//   const totalPaid = fees.reduce(
//     (sum, item) => sum + Number(item.amount_paid || 0),
//     0
//   );

//   // ✅ ADDED: expose concession aggregates for the summary screen
//   const totalOriginal = fees.reduce(
//     (sum, item) => sum + Number(item.original_amount || 0),
//     0
//   );
//   const totalConcession = fees.reduce(
//     (sum, item) => sum + Number(item.concession_amount || 0),
//     0
//   );

//   const balance = totalDue - totalPaid;

//   return {
//     totalOriginal,
//     totalConcession,
//     totalDue,
//     totalPaid,
//     balance,
//     ledger: fees
//   };
// };

// // ================= 2. EXAM ELIGIBILITY =================

// exports.checkExamEligibility = async (studentId) => {
//   const pendingRequiredFees = await StudentFee.find({
//     student_id: studentId,
//     required_for_exam: true,
//     status: { $ne: 'paid' }
//   });

//   if (pendingRequiredFees.length > 0) {
//     return {
//       eligible: false,
//       message: 'Blocked: Pending exam fees.',
//       pendingFees: pendingRequiredFees.map(f => f.fee_name)
//     };
//   }

//   return {
//     eligible: true,
//     message: 'Eligible to fill exam form'
//   };
// };

// // ================= 3. PAYMENTS & RECEIPTS =================

// // exports.recordPayment = async (
// //   studentId,
// //   amount,
// //   mode,
// //   reference_no,
// //   staffId,
// //   paymentDate = new Date(),
// //   ip = null,
// //   feeComponentId = null
// // ) => {
// //   const paymentAmount = Math.round(Number(amount) * 100) / 100;

// //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// //     throw { statusCode: 400, message: 'Invalid student ID' };
// //   }

// //   if (!mongoose.Types.ObjectId.isValid(staffId)) {
// //     throw { statusCode: 400, message: 'Invalid staff ID' };
// //   }

// //   if (
// //     feeComponentId &&
// //     !mongoose.Types.ObjectId.isValid(feeComponentId)
// //   ) {
// //     throw {
// //       statusCode: 400,
// //       message: 'Invalid fee component ID'
// //     };
// //   }

// //   if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
// //     throw {
// //       statusCode: 400,
// //       message: 'Payment amount must be greater than zero'
// //     };
// //   }

// //   if (!['cash', 'upi', 'bank', 'cheque'].includes(mode)) {
// //     throw {
// //       statusCode: 400,
// //       message: 'Invalid payment mode'
// //     };
// //   }

// //   const parsedPaymentDate = new Date(paymentDate);

// //   if (Number.isNaN(parsedPaymentDate.getTime())) {
// //     throw {
// //       statusCode: 400,
// //       message: 'Invalid payment date'
// //     };
// //   }

// //   const session = await mongoose.startSession();
// //   let result;

// //   try {
// //     await session.withTransaction(async () => {

// //       // 1. Verify and resolve student.
// //       let student = await Student.findById(studentId).session(session);

// //       if (!student) {
// //         student = await Student.findOne({
// //           user_id: studentId
// //         }).session(session);
// //       }

// //       if (!student) {
// //         const feeRecord = await StudentFee.findById(studentId)
// //           .session(session);

// //         if (feeRecord) {
// //           student = await Student.findById(feeRecord.student_id)
// //             .session(session);
// //         }
// //       }

// //       if (!student) {
// //         throw {
// //           statusCode: 404,
// //           message: 'Student not found for the provided ID'
// //         };
// //       }

// //       const actualStudentId = student._id;

// //       // 2. Fetch outstanding fee records.
// //       const feeFilter = {
// //         student_id: actualStudentId,
// //         status: { $in: ['pending', 'partial'] }
// //       };

// //       if (feeComponentId) {
// //         feeFilter.fee_component_id = feeComponentId;
// //       }

// //        const pendingFees = await StudentFee.find(feeFilter)
// //           .sort({ due_date: 1, installment_number: 1, createdAt: 1, _id: 1 })
// //           .session(session);

// //       if (pendingFees.length === 0) {
// //         throw {
// //           statusCode: 400,
// //           message: feeComponentId
// //             ? 'No outstanding balance found for the selected fee component'
// //             : 'No outstanding fee ledger found for this student'
// //         };
// //       }

// //       // 3. Calculate outstanding balance.
// //       const totalOutstanding = pendingFees.reduce((total, fee) => {
// //         return total + Math.round(
// //           (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
// //         );
// //       }, 0) / 100;

// //       if (paymentAmount > totalOutstanding) {
// //         throw {
// //           statusCode: 400,
// //           message: `Payment exceeds outstanding balance of Rs. ${totalOutstanding}`
// //         };
// //       }

// //       // 4. Generate receipt number.
// //       const year = parsedPaymentDate.getFullYear();

// //       const seq = await Sequence.getNextSequence(
// //         `receipt_no_${year}`,
// //         session
// //       );

// //       const receiptNo =
// //         `RCPT-${year}-${String(seq).padStart(5, '0')}`;

// //       // 5. Create payment record.
// //       const [payment] = await Payment.create(
// //         [{
// //           student_id: actualStudentId,
// //           amount: paymentAmount,
// //           payment_date: parsedPaymentDate,
// //           mode,
// //           reference_no: reference_no || null,
// //           receipt_no: receiptNo,
// //           created_by: staffId
// //         }],
// //         { session }
// //       );

// //       // 6. Allocate payment.
// //       let remainingAmount = Math.round(paymentAmount * 100);
// //       const allocations = [];

// //       for (const fee of pendingFees) {
// //         if (remainingAmount <= 0) break;

// //         const outstanding = Math.round(
// //           (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
// //         );

// //         if (outstanding <= 0) continue;

// //         const amountToApply = Math.min(
// //           outstanding,
// //           remainingAmount
// //         );

// //         fee.amount_paid = Math.round(
// //           (Number(fee.amount_paid) * 100 + amountToApply)
// //         ) / 100;

// //         if (fee.amount_paid >= fee.amount_due) {
// //           fee.status = 'paid';
// //         } else {
// //           fee.status = 'partial';
// //         }

// //         await fee.save({ session });

// //         allocations.push({
// //           payment_id: payment._id,
// //           student_fee_id: fee._id,
// //           amount: amountToApply / 100
// //         });

// //         remainingAmount -= amountToApply;
// //       }

// //       // 7. Ensure complete allocation.
// //       if (remainingAmount !== 0) {
// //         throw {
// //           statusCode: 400,
// //           message: 'Payment could not be fully allocated'
// //         };
// //       }

// //       // 8. Save allocation records.
// //       await PaymentAllocation.insertMany(
// //         allocations,
// //         { session }
// //       );

// //       // 9. Calculate overall student balance.
// //       const updatedFees = await StudentFee.find({
// //         student_id: actualStudentId
// //       }).session(session);

// //       const balanceAfterPaise = updatedFees.reduce(
// //         (total, fee) => {
// //           const outstanding = Math.round(
// //             (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
// //           );

// //           return total + Math.max(0, outstanding);
// //         },
// //         0
// //       );

// //       const balanceAfter = balanceAfterPaise / 100;

// //       // 10. Update payment balance.
// //       payment.balance_after = balanceAfter;
// //       await payment.save({ session });

// //       // 11. Record audit log.
// //       await auditService.logAction({
// //         userId: staffId,
// //         action: 'RECORD_PAYMENT',
// //         entity: 'Payment',
// //         entityId: payment._id,
// //         oldValues: null,
// //         newValues: {
// //           student_id: actualStudentId,
// //           amount: paymentAmount,
// //           mode,
// //           receipt_no: receiptNo,
// //           balance_after: balanceAfter,
// //           fee_component_id: feeComponentId || null,
// //           allocations
// //         },
// //         ip,
// //         session
// //       });

// //       result = {
// //         payment,
// //         allocations
// //       };
// //     });

// //     return result;

// //   } finally {
// //     await session.endSession();
// //   }
// // };
// exports.recordPayment = async (
//   studentId,
//   amount,
//   mode,
//   reference_no,
//   staffId,
//   paymentDate = new Date(),
//   ip = null,
//   feeComponentId = null
// ) => {
//   const paymentAmount = Math.round(Number(amount) * 100) / 100;

//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw { statusCode: 400, message: 'Invalid student ID' };
//   }

//   if (!mongoose.Types.ObjectId.isValid(staffId)) {
//     throw { statusCode: 400, message: 'Invalid staff ID' };
//   }

//   if (feeComponentId && !mongoose.Types.ObjectId.isValid(feeComponentId)) {
//     throw { statusCode: 400, message: 'Invalid fee component ID' };
//   }

//   if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
//     throw { statusCode: 400, message: 'Payment amount must be greater than zero' };
//   }

//   if (!['cash', 'upi', 'card', 'bank', 'cheque'].includes(mode)) {
//     throw { statusCode: 400, message: 'Invalid payment mode' };
//   }

//   const parsedPaymentDate = new Date(paymentDate);

//   if (Number.isNaN(parsedPaymentDate.getTime())) {
//     throw { statusCode: 400, message: 'Invalid payment date' };
//   }

//   // ---- No-transaction version (works on standalone MongoDB) ----
//   const touchedFees = []; // old values, used to undo if something fails
//   let payment = null;

//   try {
//     // 1. Verify and resolve student.
//     let student = await Student.findById(studentId);

//     if (!student) {
//       student = await Student.findOne({ user_id: studentId });
//     }

//     if (!student) {
//       const feeRecord = await StudentFee.findById(studentId);
//       if (feeRecord) {
//         student = await Student.findById(feeRecord.student_id);
//       }
//     }

//     if (!student) {
//       throw { statusCode: 404, message: 'Student not found for the provided ID' };
//     }

//     const actualStudentId = student._id;

//     // 2. Fetch outstanding fee records.
//     const feeFilter = {
//       student_id: actualStudentId,
//       status: { $in: ['pending', 'partial'] }
//     };

//     if (feeComponentId) {
//       feeFilter.fee_component_id = feeComponentId;
//     }

//     const pendingFees = await StudentFee.find(feeFilter).sort({
//       due_date: 1,
//       installment_number: 1,
//       createdAt: 1,
//       _id: 1
//     });

//     if (pendingFees.length === 0) {
//       throw {
//         statusCode: 400,
//         message: feeComponentId
//           ? 'No outstanding balance found for the selected fee component'
//           : 'No outstanding fee ledger found for this student'
//       };
//     }

//     // 3. Calculate outstanding balance.
//     const totalOutstanding =
//       pendingFees.reduce(
//         (total, fee) =>
//           total + Math.round((Number(fee.amount_due) - Number(fee.amount_paid)) * 100),
//         0
//       ) / 100;

//     if (paymentAmount > totalOutstanding) {
//       throw {
//         statusCode: 400,
//         message: `Payment exceeds outstanding balance of Rs. ${totalOutstanding}`
//       };
//     }

//     // 4. Generate receipt number.
//     const year = parsedPaymentDate.getFullYear();
//     const seq = await Sequence.getNextSequence(`receipt_no_${year}`);
//     const receiptNo = `RCPT-${year}-${String(seq).padStart(5, '0')}`;

//     // 2% extra charge for card payments. Fee balance reduces only by paymentAmount.
//     const cardCharge = mode === 'card' ? Math.round(paymentAmount * 2) / 100 : 0;
//     const totalAmount = Math.round((paymentAmount + cardCharge) * 100) / 100;

//     // 5. Create payment record.
//     payment = await Payment.create({
//       student_id: actualStudentId,
//       amount: paymentAmount,
//       card_charge: cardCharge,
//       total_amount: totalAmount,
//       payment_date: parsedPaymentDate,
//       mode,
//       reference_no: reference_no || null,
//       receipt_no: receiptNo,
//       created_by: staffId
//     });

//     // 6. Allocate payment.
//     let remainingAmount = Math.round(paymentAmount * 100);
//     const allocations = [];

//     for (const fee of pendingFees) {
//       if (remainingAmount <= 0) break;

//       const outstanding = Math.round(
//         (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
//       );

//       if (outstanding <= 0) continue;

//       const amountToApply = Math.min(outstanding, remainingAmount);

//       // remember old values so we can undo
//       touchedFees.push({
//         id: fee._id,
//         paid: fee.amount_paid,
//         status: fee.status
//       });

//       fee.amount_paid =
//         Math.round(Number(fee.amount_paid) * 100 + amountToApply) / 100;

//       fee.status = fee.amount_paid >= fee.amount_due ? 'paid' : 'partial';

//       await fee.save();

//       allocations.push({
//         payment_id: payment._id,
//         student_fee_id: fee._id,
//         amount: amountToApply / 100
//       });

//       remainingAmount -= amountToApply;
//     }

//     // 7. Ensure complete allocation.
//     if (remainingAmount !== 0) {
//       throw { statusCode: 400, message: 'Payment could not be fully allocated' };
//     }

//     // 8. Save allocation records.
//     await PaymentAllocation.insertMany(allocations);

//     // 9. Calculate overall student balance.
//     const updatedFees = await StudentFee.find({ student_id: actualStudentId });

//     const balanceAfter =
//       updatedFees.reduce((total, fee) => {
//         const outstanding = Math.round(
//           (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
//         );
//         return total + Math.max(0, outstanding);
//       }, 0) / 100;

//     // 10. Update payment balance.
//     payment.balance_after = balanceAfter;
//     await payment.save();

//     // 11. Audit log (a failure here must NOT undo a successful payment)
//     try {
//       await auditService.logAction({
//         userId: staffId,
//         action: 'RECORD_PAYMENT',
//         entity: 'Payment',
//         entityId: payment._id,
//         oldValues: null,
//         newValues: {
//           student_id: actualStudentId,
//           amount: paymentAmount,
//           card_charge: cardCharge,
//           total_amount: totalAmount,
//           mode,
//           receipt_no: receiptNo,
//           balance_after: balanceAfter,
//           fee_component_id: feeComponentId || null,
//           allocations
//         },
//         ip
//       });
//     } catch (auditErr) {
//       console.error('AUDIT_LOG_FAILED (payment saved):', auditErr.message);
//     }

//     return { payment, allocations };

//   } catch (err) {
//     // ---- Manual rollback ----
//     try {
//       for (const t of touchedFees.reverse()) {
//         await StudentFee.updateOne(
//           { _id: t.id },
//           { $set: { amount_paid: t.paid, status: t.status } }
//         );
//       }
//       if (payment) {
//         await PaymentAllocation.deleteMany({ payment_id: payment._id });
//         await Payment.deleteOne({ _id: payment._id });
//       }
//     } catch (rollbackErr) {
//       console.error('PAYMENT_ROLLBACK_FAILED:', rollbackErr);
//     }
//     throw err;
//   }
// };

// // ================= 4. RECEIPT JSON DATA =================

// exports.getReceiptData = async (paymentId) => {
//   if (!mongoose.Types.ObjectId.isValid(paymentId)) {
//     throw {
//       statusCode: 400,
//       message: 'Invalid payment ID'
//     };
//   }

//   const payment = await Payment.findById(paymentId)
//     .populate({
//       path: 'student_id',
//       select: 'student_id full_name email course_id batch_id',
//       populate: [
//         {
//           path: 'course_id',
//           select: 'name'
//         },
//         {
//           path: 'batch_id',
//           select: 'name'
//         }
//       ]
//     });

//   if (!payment) {
//     throw {
//       statusCode: 404,
//       message: 'Payment not found'
//     };
//   }

//   const student = payment.student_id;

//   if (!student) {
//     throw {
//       statusCode: 404,
//       message: 'Student details not found for this payment'
//     };
//   }

//   const allocations = await PaymentAllocation.find({
//     payment_id: payment._id
//   }).populate('student_fee_id', 'fee_name');

//   return {
//     receipt_no: payment.receipt_no,
//     payment_id: payment._id,
//     payment_date: payment.payment_date,
//     student: {
//       student_id: student.student_id,
//       full_name: student.full_name,
//       email: student.email
//     },
//     course: student.course_id
//       ? student.course_id.name
//       : null,
//     batch: student.batch_id
//       ? student.batch_id.name
//       : null,
//     amount: payment.amount,
//     card_charge: payment.card_charge || 0,
//     total_amount: payment.total_amount ?? payment.amount,
//     mode: payment.mode,
//     reference_no: payment.reference_no,
//     balance_after: payment.balance_after ?? null,
//     status: payment.status,
//     allocations: allocations.map(allocation => ({
//       fee_name: allocation.student_fee_id
//         ? allocation.student_fee_id.fee_name
//         : null,
//       amount: allocation.amount
//     }))
//   };
// };


// // ================= 5. RECEIPT PDF =================

// exports.generateReceiptPDF = async (paymentId) => {
//   const receipt = await exports.getReceiptData(paymentId);

//   const doc = new PDFDocument({
//     size: 'A4',
//     margins: {
//       top: 35,
//       bottom: 35,
//       left: 40,
//       right: 40
//     },
//     bufferPages: true
//   });

//   const pageWidth = doc.page.width;
//   const left = 40;
//   const right = pageWidth - 40;
//   const contentWidth = right - left;

//   const formatAmount = (amount) =>
//     `Rs. ${Number(amount || 0).toFixed(2)}`;

//   const formatDate = (date) =>
//     date
//       ? new Date(date).toLocaleDateString('en-IN', {
//           day: '2-digit',
//           month: '2-digit',
//           year: 'numeric'
//         })
//       : 'N/A';

//   const drawLine = (y) => {
//     doc
//       .moveTo(left, y)
//       .lineTo(right, y)
//       .lineWidth(0.7)
//       .strokeColor('#555555')
//       .stroke();
//   };

//   const drawSectionTitle = (title, y) => {
//     doc
//       .font('Helvetica-Bold')
//       .fontSize(11)
//       .fillColor('#000000')
//       .text(title, left + 8, y);

//     drawLine(y + 20);

//     return y + 30;
//   };

//   // OUTER RECEIPT BORDER
//   doc
//     .lineWidth(1.5)
//     .strokeColor('#000000')
//     .rect(left, 30, contentWidth, 780)
//     .stroke();

//   let y = 45;

//   // COLLEGE HEADER
//   doc
//     .font('Helvetica-Bold')
//     .fontSize(11)
//     .fillColor('#000000')
//     .text("G.G. Foundation's", left, y, {
//       width: contentWidth,
//       align: 'center'
//     });

//   y += 18;

//   doc
//     .font('Helvetica-Bold')
//     .fontSize(17)
//     .text('SAHYADRI COLLEGE OF FIRE ENGINEERING', left, y, {
//       width: contentWidth,
//       align: 'center'
//     });

//   y += 23;

//   doc
//     .font('Helvetica-Bold')
//     .fontSize(15)
//     .text('AND SAFETY MANAGEMENT', left, y, {
//       width: contentWidth,
//       align: 'center'
//     });

//   y += 22;

//   doc
//     .font('Helvetica')
//     .fontSize(9)
//     .text('Nashik, Maharashtra', left, y, {
//       width: contentWidth,
//       align: 'center'
//     });

//   y += 22;

//   drawLine(y);

//   y += 12;

//   // RECEIPT TITLE
//   doc
//     .font('Helvetica-Bold')
//     .fontSize(15)
//     .text('FEE RECEIPT', left, y, {
//       width: contentWidth,
//       align: 'center'
//     });

//   y += 28;

//   drawLine(y);

//   y += 12;

//   // RECEIPT INFORMATION
//   doc.fontSize(10).font('Helvetica');

//   doc.text(`Receipt No.: ${receipt.receipt_no || 'N/A'}`, left + 8, y);
//   doc.text(
//     `Date: ${formatDate(receipt.payment_date)}`,
//     right - 170,
//     y
//   );

//   y += 20;

//   const paymentStatus = String(receipt.status || 'completed').toUpperCase();

//   doc
//     .font('Helvetica-Bold')
//     .fillColor(paymentStatus === 'CANCELLED' ? '#B00020' : '#000000')
//     .text(`Payment Status: ${paymentStatus}`, left + 8, y);

//   doc.fillColor('#000000');

//   y += 25;

//   // STUDENT DETAILS
//   y = drawSectionTitle('STUDENT DETAILS', y);

//   doc.font('Helvetica').fontSize(10);

//   doc.text(`Student Name: ${receipt.student.full_name || 'N/A'}`, left + 8, y);
//   y += 20;

//   doc.text(`Student ID: ${receipt.student.student_id || 'N/A'}`, left + 8, y);
//   y += 20;

//   doc.text(`Course: ${receipt.course || 'N/A'}`, left + 8, y);
//   y += 20;

//   doc.text(`Batch: ${receipt.batch || 'N/A'}`, left + 8, y);
//   y += 25;

//   // PAYMENT DETAILS
//   y = drawSectionTitle('PAYMENT DETAILS', y);

//   doc.font('Helvetica').fontSize(10);

//   doc.text(
//     `Payment Mode: ${String(receipt.mode || 'N/A').toUpperCase()}`,
//     left + 8,
//     y
//   );

//   y += 20;

//   if (receipt.reference_no) {
//     doc.text(`Reference Number: ${receipt.reference_no}`, left + 8, y);
//     y += 20;
//   }

//   y += 5;

//   // FEE ALLOCATION TABLE
//   y = drawSectionTitle('FEE PARTICULARS', y);

//   const tableLeft = left + 8;
//   const tableRight = right - 8;
//   const tableWidth = tableRight - tableLeft;

//   const feeColumnWidth = tableWidth * 0.68;
//   const amountColumnWidth = tableWidth - feeColumnWidth;

//   const rowHeight = 25;

//   // TABLE HEADER
//   doc
//     .rect(tableLeft, y, tableWidth, rowHeight)
//     .fillAndStroke('#EEEEEE', '#555555');

//   doc
//     .fillColor('#000000')
//     .font('Helvetica-Bold')
//     .fontSize(10)
//     .text('Fee Particulars', tableLeft + 8, y + 7, {
//       width: feeColumnWidth - 12
//     });

//   doc.text('Amount (Rs.)', tableLeft + feeColumnWidth + 5, y + 7, {
//     width: amountColumnWidth - 10,
//     align: 'right'
//   });

//   y += rowHeight;

//   // TABLE ROWS
//   const allocations = receipt.allocations || [];

//   if (allocations.length === 0) {
//     doc
//       .rect(tableLeft, y, tableWidth, rowHeight)
//       .stroke();

//     doc
//       .font('Helvetica')
//       .fontSize(9)
//       .text('Payment allocation details not available', tableLeft + 8, y + 7);

//     y += rowHeight;
//   } else {
//     allocations.forEach((allocation) => {
//       // Avoid writing outside the receipt page.
//       if (y + rowHeight > 730) {
//         doc.addPage();
//         y = 50;
//       }

//       doc
//         .rect(tableLeft, y, tableWidth, rowHeight)
//         .stroke();

//       doc
//         .font('Helvetica')
//         .fontSize(9)
//         .fillColor('#000000')
//         .text(
//           allocation.fee_name || 'Fee Component',
//           tableLeft + 8,
//           y + 7,
//           {
//             width: feeColumnWidth - 12
//           }
//         );

//       doc.text(
//         Number(allocation.amount || 0).toFixed(2),
//         tableLeft + feeColumnWidth + 5,
//         y + 7,
//         {
//           width: amountColumnWidth - 10,
//           align: 'right'
//         }
//       );

//       y += rowHeight;
//     });
//   }

//   y += 15;

//   // CARD CHARGE BREAKUP
//   if (receipt.card_charge > 0) {
//     doc.font('Helvetica').fontSize(10);
//     doc.text(`Fee Amount: ${formatAmount(receipt.amount)}`, left + 8, y);
//     y += 18;
//     doc.text(`Card Charge (2%): ${formatAmount(receipt.card_charge)}`, left + 8, y);
//     y += 22;
//   }

//   // TOTAL AMOUNT
//   doc
//     .font('Helvetica-Bold')
//     .fontSize(12)
//     .text('TOTAL AMOUNT RECEIVED:', left + 8, y);

//   doc.text(
//     formatAmount(receipt.total_amount),
//     right - 160,
//     y,
//     {
//       width: 150,
//       align: 'right'
//     }
//   );

//   y += 30;

//   // AMOUNT IN WORDS
//   doc
//     .font('Helvetica-Bold')
//     .fontSize(10)
//     .text('Amount in Words:', left + 8, y);

//   y += 17;

//   doc
//     .font('Helvetica')
//     .fontSize(10)
//     .text(numberToWords(receipt.total_amount), left + 8, y, {
//       width: contentWidth - 20
//     });

//   y += 35;

//   // CANCELLED PAYMENT INFORMATION
//   if (paymentStatus === 'CANCELLED') {
//     doc
//       .font('Helvetica-Bold')
//       .fontSize(12)
//       .fillColor('#B00020')
//       .text('CANCELLED PAYMENT - NOT VALID FOR PAYMENT PROOF', left + 8, y, {
//         width: contentWidth - 16,
//         align: 'center'
//       });

//     doc.fillColor('#000000');
//     y += 25;
//   }

//   // SIGNATURE AREA
//   const signatureY = Math.max(y + 35, 700);

//   drawLine(signatureY);

//   doc
//     .font('Helvetica')
//     .fontSize(9)
//     .text('Student Signature', left + 15, signatureY + 12);

//   doc.text(
//     'Authorized Signature',
//     right - 150,
//     signatureY + 12,
//     {
//       width: 135,
//       align: 'center'
//     }
//   );

//   // FOOTER
//   doc
//     .font('Helvetica-Oblique')
//     .fontSize(8)
//     .fillColor('#555555')
//     .text(
//       'This is a computer-generated receipt.',
//       left,
//       780,
//       {
//         width: contentWidth,
//         align: 'center'
//       }
//     );

//   doc.end();

//   return doc;
// };

// // ================= 6. PENDING FEES LIST =================

// // exports.getPendingFeesList = async () => {
// //   const fees = await StudentFee.find({
// //     status: { $ne: 'paid' }
// //   })
// //     .populate('student_id', 'full_name phone student_id')
// //     .populate('course_id', 'name');

// //   return fees.filter(fee => fee.student_id !== null);
// // };
// exports.getPendingFeesList = async () => {
//   const fees = await StudentFee.find({
//     status: { $ne: 'paid' }
//   })
//     .sort({ createdAt: -1, _id: -1 })   // ✅ ADD THIS: newest first
//     .populate('student_id', 'full_name phone student_id')
//     .populate('course_id', 'name');

//   return fees.filter(fee => fee.student_id !== null);
// };

// // ================= 7. CANCEL PAYMENT =================

// exports.cancelPayment = async (
//   paymentId,
//   reason,
//   adminId,
//   ip = null
// ) => {
//   if (!mongoose.Types.ObjectId.isValid(paymentId)) {
//     throw { statusCode: 400, message: 'Invalid payment ID' };
//   }

//   if (!mongoose.Types.ObjectId.isValid(adminId)) {
//     throw { statusCode: 400, message: 'Invalid admin ID' };
//   }

//   if (typeof reason !== 'string' || !reason.trim()) {
//     throw { statusCode: 400, message: 'Cancellation reason is required' };
//   }

//   // ---- No-transaction version (works on standalone MongoDB) ----
//   const touchedFees = [];      // old values, used to undo if something fails
//   let paymentClaimed = false;  // true once we flip the payment to 'cancelled'
//   let originalPayment = null;

//   try {
//     // 1. Fetch payment.
//     const payment = await Payment.findById(paymentId);

//     if (!payment) {
//       throw { statusCode: 404, message: 'Payment not found' };
//     }

//     if (payment.status === 'cancelled') {
//       throw { statusCode: 409, message: 'Payment is already cancelled' };
//     }

//     originalPayment = {
//       status: payment.status,
//       amount: payment.amount,
//       receipt_no: payment.receipt_no
//     };

//     // 2. Fetch exact payment allocations.
//     const allocations = await PaymentAllocation.find({
//       payment_id: payment._id
//     });

//     if (allocations.length === 0) {
//       throw {
//         statusCode: 409,
//         message: 'Payment allocations not found. Cancellation requires manual reconciliation.'
//       };
//     }

//     // 3. Verify allocation total.
//     const allocatedPaise = allocations.reduce(
//       (total, allocation) =>
//         total + Math.round(Number(allocation.amount) * 100),
//       0
//     );

//     const paymentPaise = Math.round(Number(payment.amount) * 100);

//     if (allocatedPaise !== paymentPaise) {
//       throw {
//         statusCode: 409,
//         message: 'Payment allocation total does not match payment amount'
//       };
//     }

//     // 4. Validate ALL reversals first (no writes yet).
//     const plan = [];

//     for (const allocation of allocations) {
//       const fee = await StudentFee.findById(allocation.student_fee_id);

//       if (!fee) {
//         throw {
//           statusCode: 409,
//           message: `Fee ledger record not found for allocation ${allocation._id}`
//         };
//       }

//       if (fee.student_id.toString() !== payment.student_id.toString()) {
//         throw {
//           statusCode: 409,
//           message: 'Payment allocation belongs to a different student'
//         };
//       }

//       const feePaidPaise = Math.round(Number(fee.amount_paid) * 100);
//       const allocationPaise = Math.round(Number(allocation.amount) * 100);

//       if (feePaidPaise < allocationPaise) {
//         throw {
//           statusCode: 409,
//           message: `Cannot reverse allocation for ${fee.fee_name}: paid amount is insufficient`
//         };
//       }

//       plan.push({ fee, allocationPaise });
//     }

//     // 5. Claim the payment atomically (stops two admins cancelling it at once).
//     const claimed = await Payment.findOneAndUpdate(
//       { _id: payment._id, status: { $ne: 'cancelled' } },
//       {
//         $set: {
//           status: 'cancelled',
//           cancel_reason: reason.trim(),
//           cancelled_by: adminId
//         }
//       },
//       { new: true }
//     );

//     if (!claimed) {
//       throw { statusCode: 409, message: 'Payment is already cancelled' };
//     }

//     paymentClaimed = true;

//     // 6. Reverse allocations.
//     const reversedAllocations = [];

//     for (const { fee, allocationPaise } of plan) {
//       // remember old values so we can undo
//       touchedFees.push({
//         id: fee._id,
//         paid: fee.amount_paid,
//         status: fee.status
//       });

//       const feePaidPaise = Math.round(Number(fee.amount_paid) * 100);
//       fee.amount_paid = (feePaidPaise - allocationPaise) / 100;

//       if (fee.amount_paid <= 0) {
//         fee.amount_paid = 0;
//         fee.status = 'pending';
//       } else if (fee.amount_paid >= fee.amount_due) {
//         fee.status = 'paid';
//       } else {
//         fee.status = 'partial';
//       }

//       await fee.save();

//       reversedAllocations.push({
//         student_fee_id: fee._id,
//         fee_name: fee.fee_name,
//         reversed_amount: allocationPaise / 100,
//         remaining_paid: fee.amount_paid,
//         status: fee.status
//       });
//     }

//     // 7. Audit log (a failure here must NOT undo a successful cancellation)
//     try {
//       await auditService.logAction({
//         userId: adminId,
//         action: 'CANCEL_PAYMENT',
//         entity: 'Payment',
//         entityId: claimed._id,
//         oldValues: originalPayment,
//         newValues: {
//           status: 'cancelled',
//           amount: claimed.amount,
//           receipt_no: claimed.receipt_no,
//           reason: reason.trim(),
//           reversed_allocations: reversedAllocations
//         },
//         ip
//       });
//     } catch (auditErr) {
//       console.error('AUDIT_LOG_FAILED (payment cancelled):', auditErr.message);
//     }

//     return {
//       payment_id: claimed._id,
//       receipt_no: claimed.receipt_no,
//       status: claimed.status,
//       cancel_reason: claimed.cancel_reason,
//       reversed_allocations: reversedAllocations,
//       message: 'Payment cancelled and original allocations reversed successfully'
//     };

//   } catch (err) {
//     // ---- Manual rollback ----
//     try {
//       for (const t of touchedFees.reverse()) {
//         await StudentFee.updateOne(
//           { _id: t.id },
//           { $set: { amount_paid: t.paid, status: t.status } }
//         );
//       }

//       if (paymentClaimed) {
//         await Payment.updateOne(
//           { _id: paymentId },
//           {
//             $set: { status: 'active', cancel_reason: null, cancelled_by: null }
//           }
//         );
//       }
//     } catch (rollbackErr) {
//       console.error('CANCEL_ROLLBACK_FAILED:', rollbackErr);
//     }
//     throw err;
//   }
// };

// // ================= 8. EDIT FEE LEDGER =================

// exports.updateFeeLedger = async (feeId, updateData, adminId, ip = null) => {
//   if (!mongoose.Types.ObjectId.isValid(feeId)) {
//     throw { statusCode: 400, message: 'Invalid fee record ID' };
//   }

//   const fee = await StudentFee.findById(feeId);

//   if (!fee) {
//     throw { statusCode: 404, message: 'Fee ledger record not found' };
//   }

//   const oldValues = fee.toObject();

//   // ✅ ADDED: allow editing fee name
//   if (updateData.fee_name !== undefined) {
//     fee.fee_name = String(updateData.fee_name).trim();
//   }

//   // ✅ ADDED: allow editing original_amount
//   if (updateData.original_amount !== undefined) {
//     fee.original_amount = Number(updateData.original_amount);
//   }

//   // Concession is allowed only on tuition fees
//   if (Number(updateData.concession_amount) > 0 && !isTuition(fee.fee_name)) {
//     throw { statusCode: 400, message: 'Concession is allowed only on tuition fees' };
//   }

//   // ✅ ADDED: allow editing concession_amount
//   if (updateData.concession_amount !== undefined) {
//     fee.concession_amount = Number(updateData.concession_amount);
//   }

//   // ✅ ADDED: allow editing concession_reason
//   if (updateData.concession_reason !== undefined) {
//     fee.concession_reason = updateData.concession_reason;
//   }

//   // ✅ ADDED: allow editing concession_id
//   if (updateData.concession_id !== undefined) {
//     fee.concession_id = updateData.concession_id;
//   }

//   // 1. Update Amount Due (with safety checks)
//   if (updateData.amount_due !== undefined) {
//     const newAmountDue = Number(updateData.amount_due);

//     if (newAmountDue < fee.amount_paid) {
//       throw {
//         statusCode: 400,
//         message: `Amount due (${newAmountDue}) cannot be less than the amount already paid (${fee.amount_paid}).`
//       };
//     }
//     fee.amount_due = newAmountDue;
//   } else if (
//     updateData.original_amount !== undefined ||
//     updateData.concession_amount !== undefined
//   ) {
//     // ✅ ADDED: auto-derive amount_due when only gross/concession changed
//     const derivedDue = Math.round(
//       (Number(fee.original_amount || 0) - Number(fee.concession_amount || 0)) * 100
//     ) / 100;

//     if (derivedDue < fee.amount_paid) {
//       throw {
//         statusCode: 400,
//         message: `Derived amount due (${derivedDue}) cannot be less than the amount already paid (${fee.amount_paid}).`
//       };
//     }
//     fee.amount_due = derivedDue;
//   }

//   // 2. Update Due Date
//   if (updateData.due_date !== undefined) {
//     fee.due_date = updateData.due_date;
//   }

//   // 3. Update Required for Exam status
//   if (updateData.required_for_exam !== undefined) {
//     fee.required_for_exam = updateData.required_for_exam;
//   }

//   // 4. Recalculate Status automatically based on new amounts
//   if (fee.amount_paid >= fee.amount_due) {
//     fee.status = 'paid';
//   } else if (fee.amount_paid > 0) {
//     fee.status = 'partial';
//   } else {
//     fee.status = 'pending';
//   }

//   fee.updated_by = adminId;
//   await fee.save();

//   // 5. Audit Log
//   await auditService.logAction({
//     userId: adminId,
//     action: 'UPDATE_FEE_LEDGER',
//     entity: 'StudentFee',
//     entityId: fee._id,
//     oldValues,
//     newValues: fee.toObject(),
//     ip,
//   });

//   return fee;
// };

// // // ================= 9. EDIT STUDENT TOTAL FEE (Super Admin) =================
// // // Changes the student's total fee by spreading the difference across the
// // // unpaid, non-surcharge ledger rows (proportional to what is still pending).
// // // Paid amounts are never touched.
// // exports.updateStudentTotalFee = async (studentId, newTotalFee, reason, adminId, ip = null) => {
// //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// //     throw { statusCode: 400, message: 'Invalid student ID' };
// //   }

// //   const newTotal = Number(newTotalFee);
// //   if (!Number.isFinite(newTotal) || newTotal < 0) {
// //     throw { statusCode: 400, message: 'Total fee must be a valid non-negative number' };
// //   }

// //   const toPaise = (n) => Math.round(Number(n || 0) * 100);

// //   const session = await mongoose.startSession();
// //   let result;
// //   let auditPayload;

// //   try {
// //     await session.withTransaction(async () => {
// //       const fees = await StudentFee.find({ student_id: studentId })
// //         .sort({ due_date: 1, installment_number: 1 })
// //         .session(session);

// //       if (!fees.length) {
// //         throw { statusCode: 404, message: 'No fee records found for this student' };
// //       }

// //       const oldValues = fees.map((f) => ({
// //         _id: f._id,
// //         fee_name: f.fee_name,
// //         installment_number: f.installment_number,
// //         amount_due: f.amount_due,
// //         status: f.status,
// //       }));

// //       const currentPaise = fees.reduce((s, f) => s + toPaise(f.amount_due), 0);
// //       const paidPaise = fees.reduce((s, f) => s + toPaise(f.amount_paid), 0);
// //       const newPaise = toPaise(newTotal);

// //       if (newPaise < paidPaise) {
// //         throw {
// //           statusCode: 400,
// //           message: `Total fee (${newTotal}) cannot be less than the amount already paid (${paidPaise / 100}).`,
// //         };
// //       }

// //       const diff = newPaise - currentPaise;
// //       if (diff === 0) {
// //         throw { statusCode: 400, message: 'New total fee is the same as the current total fee' };
// //       }

// //       // Rows that can absorb the change: not a surcharge, not fully paid
// //       const pendingOf = (f) => toPaise(f.amount_due) - toPaise(f.amount_paid);
// //       const editable = fees.filter((f) => !f.is_surcharge && pendingOf(f) > 0);

// //       if (!editable.length) {
// //         throw {
// //           statusCode: 409,
// //           message: 'No unpaid fee rows available to adjust. Use the ledger edit for a specific row.',
// //         };
// //       }

// //       const pendingSum = editable.reduce((s, f) => s + pendingOf(f), 0);

// //       if (diff < 0 && Math.abs(diff) > pendingSum) {
// //         throw {
// //           statusCode: 400,
// //           message: 'Reduction is more than the unpaid balance of editable rows.',
// //         };
// //       }

// //       // Proportional split (in paise)
// //       const shares = editable.map((f) => Math.trunc((diff * pendingOf(f)) / pendingSum));
// //       let remainder = diff - shares.reduce((s, x) => s + x, 0);
// //       const step = remainder > 0 ? 1 : -1;

// //       // Hand out leftover paise one by one, without making any row's pending negative
// //       let guard = 0;
// //       while (remainder !== 0 && guard < 100000) {
// //         for (let i = 0; i < editable.length && remainder !== 0; i++) {
// //           if (pendingOf(editable[i]) + shares[i] + step >= 0) {
// //             shares[i] += step;
// //             remainder -= step;
// //           }
// //         }
// //         guard++;
// //       }

// //       // Apply
// //       for (let i = 0; i < editable.length; i++) {
// //         const f = editable[i];
// //         f.amount_due = (toPaise(f.amount_due) + shares[i]) / 100;

// //         if (toPaise(f.amount_paid) >= toPaise(f.amount_due)) f.status = 'paid';
// //         else if (toPaise(f.amount_paid) > 0) f.status = 'partial';
// //         else f.status = 'pending';

// //         f.updated_by = adminId;
// //         await f.save({ session });
// //       }

// //       result = {
// //         student_id: studentId,
// //         old_total_fee: currentPaise / 100,
// //         new_total_fee: newPaise / 100,
// //         total_paid: paidPaise / 100,
// //         pending: (newPaise - paidPaise) / 100,
// //         rows_updated: editable.length,
// //       };

// //       auditPayload = {
// //         oldValues,
// //         newValues: {
// //           total_fee: newPaise / 100,
// //           reason,
// //           rows: editable.map((f) => ({ _id: f._id, amount_due: f.amount_due, status: f.status })),
// //         },
// //       };
// //     });
// //   } finally {
// //     await session.endSession();
// //   }

// //   // Audit log (after the transaction commits)
// //   await auditService.logAction({
// //     userId: adminId,
// //     action: 'UPDATE_STUDENT_TOTAL_FEE',
// //     entity: 'StudentFee',
// //     entityId: studentId,
// //     oldValues: auditPayload.oldValues,
// //     newValues: auditPayload.newValues,
// //     ip,
// //   });

// //   return result;
// // };
// exports.updateStudentTotalFee = async (studentId, newTotalFee, reason, adminId, ip = null) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw { statusCode: 400, message: 'Invalid student ID' };
//   }

//   const newTotal = Number(newTotalFee);
//   if (!Number.isFinite(newTotal) || newTotal < 0) {
//     throw { statusCode: 400, message: 'Total fee must be a valid non-negative number' };
//   }

//   const toPaise = (n) => Math.round(Number(n || 0) * 100);

//   // ---- No-transaction version (works on standalone MongoDB) ----
//   const touched = []; // old values, used to undo if a save fails midway

//   try {
//     const fees = await StudentFee.find({ student_id: studentId }).sort({
//       due_date: 1,
//       installment_number: 1,
//     });

//     if (!fees.length) {
//       throw { statusCode: 404, message: 'No fee records found for this student' };
//     }

//     const oldValues = fees.map((f) => ({
//       _id: f._id,
//       fee_name: f.fee_name,
//       installment_number: f.installment_number,
//       amount_due: f.amount_due,
//       original_amount: f.original_amount,
//       status: f.status,
//     }));

//     const currentPaise = fees.reduce((s, f) => s + toPaise(f.amount_due), 0);
//     const paidPaise = fees.reduce((s, f) => s + toPaise(f.amount_paid), 0);
//     const newPaise = toPaise(newTotal);

//     if (newPaise < paidPaise) {
//       throw {
//         statusCode: 400,
//         message: `Total fee (${newTotal}) cannot be less than the amount already paid (${paidPaise / 100}).`,
//       };
//     }

//     const diff = newPaise - currentPaise;
//     if (diff === 0) {
//       throw { statusCode: 400, message: 'New total fee is the same as the current total fee' };
//     }

//     // Rows that can absorb the change: not a surcharge, not fully paid
//     const pendingOf = (f) => toPaise(f.amount_due) - toPaise(f.amount_paid);
//     const editable = fees.filter((f) => !f.is_surcharge && pendingOf(f) > 0);

//     if (!editable.length) {
//       throw {
//         statusCode: 409,
//         message: 'No unpaid fee rows available to adjust. Use the ledger edit for a specific row.',
//       };
//     }

//     const pendingSum = editable.reduce((s, f) => s + pendingOf(f), 0);

//     if (diff < 0 && Math.abs(diff) > pendingSum) {
//       throw {
//         statusCode: 400,
//         message: 'Reduction is more than the unpaid balance of editable rows.',
//       };
//     }

//     // Proportional split (in paise)
//     const shares = editable.map((f) => Math.trunc((diff * pendingOf(f)) / pendingSum));
//     let remainder = diff - shares.reduce((s, x) => s + x, 0);
//     const step = remainder > 0 ? 1 : -1;

//     // Hand out leftover paise one by one, without making any row's pending negative
//     let guard = 0;
//     while (remainder !== 0 && guard < 100000) {
//       for (let i = 0; i < editable.length && remainder !== 0; i++) {
//         if (pendingOf(editable[i]) + shares[i] + step >= 0) {
//           shares[i] += step;
//           remainder -= step;
//         }
//       }
//       guard++;
//     }

//     // Apply. Concession is kept as is; original_amount moves by the same share
//     // so that original_amount - concession_amount stays equal to amount_due.
//     for (let i = 0; i < editable.length; i++) {
//       const f = editable[i];

//       touched.push({
//         id: f._id,
//         amount_due: f.amount_due,
//         original_amount: f.original_amount,
//         status: f.status,
//         updated_by: f.updated_by,
//       });

//       f.amount_due = (toPaise(f.amount_due) + shares[i]) / 100;
//       f.original_amount = (toPaise(f.original_amount) + shares[i]) / 100;

//       if (toPaise(f.amount_paid) >= toPaise(f.amount_due)) f.status = 'paid';
//       else if (toPaise(f.amount_paid) > 0) f.status = 'partial';
//       else f.status = 'pending';

//       f.updated_by = adminId;
//       await f.save();
//     }

//     const result = {
//       student_id: studentId,
//       old_total_fee: currentPaise / 100,
//       new_total_fee: newPaise / 100,
//       total_paid: paidPaise / 100,
//       pending: (newPaise - paidPaise) / 100,
//       rows_updated: editable.length,
//     };

//     // Audit log (a failure here must NOT undo a successful update)
//     try {
//       await auditService.logAction({
//         userId: adminId,
//         action: 'UPDATE_STUDENT_TOTAL_FEE',
//         entity: 'StudentFee',
//         entityId: studentId,
//         oldValues,
//         newValues: {
//           total_fee: newPaise / 100,
//           reason,
//           rows: editable.map((f) => ({
//             _id: f._id,
//             amount_due: f.amount_due,
//             original_amount: f.original_amount,
//             status: f.status,
//           })),
//         },
//         ip,
//       });
//     } catch (auditErr) {
//       console.error('AUDIT_LOG_FAILED (total fee updated):', auditErr.message);
//     }

//     return result;
//   } catch (err) {
//     // ---- Manual rollback ----
//     try {
//       for (const t of touched.reverse()) {
//         await StudentFee.updateOne(
//           { _id: t.id },
//           {
//             $set: {
//               amount_due: t.amount_due,
//               original_amount: t.original_amount,
//               status: t.status,
//               updated_by: t.updated_by,
//             },
//           }
//         );
//       }
//     } catch (rollbackErr) {
//       console.error('TOTAL_FEE_ROLLBACK_FAILED:', rollbackErr);
//     }
//     throw err;
//   }
// };

const mongoose = require('mongoose');
const { isTuition, limitToTuition } = require('../models/ConcessionMaster');
const Student = require('../../students/models/Student');
const PaymentAllocation = require('../models/PaymentAllocation');
const auditService = require('../../audit/services/auditService');
const StudentFee = require('../models/StudentFee');
const FeeComponent = require('../../courses/models/FeeComponent');
const Course = require('../../courses/models/Course');
const totalPlanService = require('../../courses/services/totalPlanService');
const Payment = require('../models/Payment');
const Sequence = require('../../courses/models/Sequence');
const ConcessionMaster = require('../models/ConcessionMaster'); // ✅ ADDED
const PDFDocument = require('pdfkit');

const numberToWords = (num) => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const words = (n) => {
    if (n < 20) return ones[n];
    if (n < 100) return `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim();
    if (n < 1000) return `${ones[Math.floor(n / 100)]} Hundred ${words(n % 100)}`.trim();
    if (n < 100000) return `${words(Math.floor(n / 1000))} Thousand ${words(n % 1000)}`.trim();
    if (n < 10000000) return `${words(Math.floor(n / 100000))} Lakh ${words(n % 100000)}`.trim();
    return `${words(Math.floor(n / 10000000))} Crore ${words(n % 10000000)}`.trim();
  };
  const total = Math.round(Number(num || 0) * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  return `Rupees ${words(rupees) || 'Zero'}${paise ? ` and ${words(paise)} Paise` : ''} Only`;
};

// ================= 1. FEE LEDGER =================
exports.generateFeeLedger = async (studentId, courseId, adminId = null, ip = null, customPlan = null) => {
  // ── 1. Load student ──
  const student = await Student.findById(studentId).select(
    'chosen_installment_plan_id chosen_installment_plan_name payment_plan concession_id lifecycle_stage stage_status'
  );

  if (!student) {
    throw { statusCode: 404, message: 'Student not found' };
  }

  // 🚨 FIX: Auto-move to Fees stage so the API doesn't block the request
  if (student.lifecycle_stage !== 'fees') {
    student.lifecycle_stage = 'fees';
    student.stage_status = 'in_progress';
    await student.save();
  }

  // ── 2. Load course fee components ──
  const components = await FeeComponent.find({
    course_id: courseId,
    status: 'active',
  });

  if (!components.length) {
    throw {
      statusCode: 400,
      message: 'No active fee components found for this course',
    };
  }

  // ── 3. Load student's concession (if any) ──
  let concession = null;
  if (student.concession_id) {
    concession = await ConcessionMaster.findById(student.concession_id).lean();
    concession = limitToTuition(concession, components);
  }

  // ── 4. Find which (component, installment) pairs already exist ──
  const existing = await StudentFee.find({
    student_id: studentId,
    course_id: courseId,
  }).select('fee_component_id installment_number').lean();

  const existingKeys = new Set(
    existing.map((f) => `${f.fee_component_id.toString()}_${f.installment_number}`)
  );

  // ── 5. Build the rows to add ──
  const round2 = (n) => Math.round(n * 100) / 100;
  const today = new Date();
  const newEntries = [];

  const computeConcessionAmount = (base, con, compId) => {
    if (!con) return 0;
    const applies =
      con.applicable_to === 'all_fees' ||
      (Array.isArray(con.specific_fee_ids) &&
        con.specific_fee_ids.some((id) => String(id) === String(compId)));
    if (!applies) return 0;
    return con.type === 'percentage'
      ? round2((base * con.value) / 100)
      : round2(Math.min(con.value, base));
  };

  // 🚨 NEW LOGIC: Check if the frontend sent a custom plan from the modal
  if (customPlan && Array.isArray(customPlan) && customPlan.length > 0) {

    // Calculate totals to distribute proportionally across multiple fee components
    const totalCustomAmount = customPlan.reduce((sum, inst) => sum + Number(inst.amount), 0);
    const totalComponentAmount = components.reduce((sum, c) => sum + Number(c.one_time_amount), 0) || 1;

    for (const comp of components) {
      const ratio = Number(comp.one_time_amount) / totalComponentAmount;

      customPlan.forEach((inst, idx) => {
        const key = `${comp._id}_${idx + 1}`;
        if (existingKeys.has(key)) return; // Skip if already exists

        // Calculate this component's share of the custom amount
        const baseAmountForComp = round2(Number(inst.amount) * ratio);
        if (baseAmountForComp <= 0) return;

        const concessionAmount = computeConcessionAmount(baseAmountForComp, concession, comp._id);
        const netAmount = round2(baseAmountForComp - concessionAmount);

        // ✅ FIX: Store original_amount and concession_amount on EVERY row
        newEntries.push({
          student_id: studentId,
          course_id: courseId,
          fee_component_id: comp._id,
          fee_name: comp.name,
          original_amount: baseAmountForComp,
          concession_id: concession ? concession._id : null,
          concession_amount: concessionAmount,
          concession_reason: concession ? concession.name : null,
          amount_due: netAmount,
          amount_paid: 0,
          installment_number: idx + 1,
          total_installments: customPlan.length,
          due_date: new Date(inst.dueDate),
          required_for_exam: comp.required_for_exam,
          status: 'pending',
        });
      });
    }
  } else {
    // ── Course-level (total fee) plan chosen at admission ──
    let coursePlan = null;
    if (student.payment_plan === 'installments' && student.chosen_installment_plan_id) {
      const course = await Course.findById(courseId).select('installment_plans').lean();
      coursePlan = totalPlanService.findCoursePlan(course, student.chosen_installment_plan_id);
    }

    if (coursePlan) {
      const populated = await FeeComponent.find({ course_id: courseId, status: 'active' })
        .populate('fee_category_id', 'default_payment_rule');
      const rows = totalPlanService.buildTotalPlanFeeRows({
        studentId,
        courseId,
        components: populated,
        plan: coursePlan,
        concession,
        computeConcession: (base, con, compId) => computeConcessionAmount(base, con, compId),
        rowStyle: 'per_row',
        startDate: today,
      });
      rows.forEach((row) => {
        if (!existingKeys.has(`${row.fee_component_id}_${row.installment_number}`)) {
          newEntries.push(row);
        }
      });
    }

    // ── FALLBACK: Use system config plan (existing logic) ──
    for (const comp of coursePlan ? [] : components) {
      const planMode = student.payment_plan === 'installments' ? 'installments' : 'one_time';

      if (planMode === 'one_time') {
        const key = `${comp._id}_1`;
        if (existingKeys.has(key)) continue;

        const baseAmount = Number(comp.one_time_amount);
        const concessionAmount = computeConcessionAmount(baseAmount, concession, comp._id);

        newEntries.push({
          student_id: studentId,
          course_id: courseId,
          fee_component_id: comp._id,
          fee_name: comp.name,
          original_amount: baseAmount,
          concession_id: concession ? concession._id : null,
          concession_amount: concessionAmount,
          concession_reason: concession ? concession.name : null,
          amount_due: round2(baseAmount - concessionAmount),
          amount_paid: 0,
          installment_number: 1,
          total_installments: 1,
          due_date: today,
          required_for_exam: comp.required_for_exam,
          status: 'pending',
        });
        continue;
      }

      // System installments
      const chosenPlanId = student.chosen_installment_plan_id;
      const plan = (comp.installment_plans || []).find(
        (p) => String(p._id) === String(chosenPlanId)
      );
      if (!plan) continue;

      const baseTotal = Number(plan.total_amount);
      const concessionAmount = computeConcessionAmount(baseTotal, concession, comp._id);
      const netTotal = round2(baseTotal - concessionAmount);

      const baseAmounts = plan.installment_amounts.map(Number);
      const baseSum = baseAmounts.reduce((s, a) => s + a, 0);
      if (baseSum <= 0) continue;

      const netAmounts = baseAmounts.map((a) => round2((a / baseSum) * netTotal));
      const netSum = netAmounts.reduce((s, a) => s + a, 0);
      netAmounts[netAmounts.length - 1] = round2(
        netAmounts[netAmounts.length - 1] + (netTotal - netSum)
      );

      plan.installment_amounts.forEach((_, idx) => {
        const key = `${comp._id}_${idx + 1}`;
        if (existingKeys.has(key)) return;

        const daysOffset = Number(plan.due_days_from_start?.[idx] ?? idx * 30);
        const dueDate = new Date(today);
        dueDate.setDate(dueDate.getDate() + daysOffset);

        // ✅ FIX: Per-row original_amount and concession_amount
        const grossPerInst = baseAmounts[idx];
        const concessionPerInst = round2(grossPerInst - netAmounts[idx]);

        newEntries.push({
          student_id: studentId,
          course_id: courseId,
          fee_component_id: comp._id,
          fee_name: comp.name,
          original_amount: grossPerInst,
          concession_id: concession ? concession._id : null,
          concession_amount: concessionPerInst,
          concession_reason: concession ? concession.name : null,
          amount_due: netAmounts[idx],
          amount_paid: 0,
          installment_number: idx + 1,
          total_installments: plan.number_of_installments,
          due_date: dueDate,
          required_for_exam: comp.required_for_exam,
          status: 'pending',
        });
      });
    }
  }

  // ── 6. Insert new rows ──
  if (newEntries.length > 0) {
    await StudentFee.insertMany(newEntries);
  }

  // ── 7. Return the full ledger ──
  const result = await StudentFee.find({
    student_id: studentId,
    course_id: courseId,
  }).sort({ fee_component_id: 1, installment_number: 1 });

  // ── 8. Audit ──
  if (adminId && newEntries.length > 0) {
    await auditService.logAction({
      userId: adminId,
      action: 'GENERATE_FEE_LEDGER',
      entity: 'StudentFee',
      entityId: studentId,
      oldValues: null,
      newValues: {
        student_id: studentId,
        course_id: courseId,
        payment_plan: customPlan ? 'custom' : student.payment_plan,
        generated_count: newEntries.length,
      },
      ip,
    });
  }

  return result;
};

exports.getFeeSummary = async (studentId) => {
  const fees = await StudentFee.find({
    student_id: studentId
  }).populate('course_id', 'name');

  if (!fees || fees.length === 0) {
    throw {
      statusCode: 404,
      message: 'No fee records found for this student'
    };
  }

  const totalDue = fees.reduce(
    (sum, item) => sum + Number(item.amount_due || 0),
    0
  );

  const totalPaid = fees.reduce(
    (sum, item) => sum + Number(item.amount_paid || 0),
    0
  );

  // ✅ ADDED: expose concession aggregates for the summary screen
  const totalOriginal = fees.reduce(
    (sum, item) => sum + Number(item.original_amount || 0),
    0
  );
  const totalConcession = fees.reduce(
    (sum, item) => sum + Number(item.concession_amount || 0),
    0
  );

  const balance = totalDue - totalPaid;

  return {
    totalOriginal,
    totalConcession,
    totalDue,
    totalPaid,
    balance,
    ledger: fees
  };
};

// ================= 2. EXAM ELIGIBILITY =================

exports.checkExamEligibility = async (studentId) => {
  const pendingRequiredFees = await StudentFee.find({
    student_id: studentId,
    required_for_exam: true,
    status: { $ne: 'paid' }
  });

  if (pendingRequiredFees.length > 0) {
    return {
      eligible: false,
      message: 'Blocked: Pending exam fees.',
      pendingFees: pendingRequiredFees.map(f => f.fee_name)
    };
  }

  return {
    eligible: true,
    message: 'Eligible to fill exam form'
  };
};

// ================= 3. PAYMENTS & RECEIPTS =================

// exports.recordPayment = async (
//   studentId,
//   amount,
//   mode,
//   reference_no,
//   staffId,
//   paymentDate = new Date(),
//   ip = null,
//   feeComponentId = null
// ) => {
//   const paymentAmount = Math.round(Number(amount) * 100) / 100;

//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw { statusCode: 400, message: 'Invalid student ID' };
//   }

//   if (!mongoose.Types.ObjectId.isValid(staffId)) {
//     throw { statusCode: 400, message: 'Invalid staff ID' };
//   }

//   if (
//     feeComponentId &&
//     !mongoose.Types.ObjectId.isValid(feeComponentId)
//   ) {
//     throw {
//       statusCode: 400,
//       message: 'Invalid fee component ID'
//     };
//   }

//   if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
//     throw {
//       statusCode: 400,
//       message: 'Payment amount must be greater than zero'
//     };
//   }

//   if (!['cash', 'upi', 'bank', 'cheque'].includes(mode)) {
//     throw {
//       statusCode: 400,
//       message: 'Invalid payment mode'
//     };
//   }

//   const parsedPaymentDate = new Date(paymentDate);

//   if (Number.isNaN(parsedPaymentDate.getTime())) {
//     throw {
//       statusCode: 400,
//       message: 'Invalid payment date'
//     };
//   }

//   const session = await mongoose.startSession();
//   let result;

//   try {
//     await session.withTransaction(async () => {

//       // 1. Verify and resolve student.
//       let student = await Student.findById(studentId).session(session);

//       if (!student) {
//         student = await Student.findOne({
//           user_id: studentId
//         }).session(session);
//       }

//       if (!student) {
//         const feeRecord = await StudentFee.findById(studentId)
//           .session(session);

//         if (feeRecord) {
//           student = await Student.findById(feeRecord.student_id)
//             .session(session);
//         }
//       }

//       if (!student) {
//         throw {
//           statusCode: 404,
//           message: 'Student not found for the provided ID'
//         };
//       }

//       const actualStudentId = student._id;

//       // 2. Fetch outstanding fee records.
//       const feeFilter = {
//         student_id: actualStudentId,
//         status: { $in: ['pending', 'partial'] }
//       };

//       if (feeComponentId) {
//         feeFilter.fee_component_id = feeComponentId;
//       }

//        const pendingFees = await StudentFee.find(feeFilter)
//           .sort({ due_date: 1, installment_number: 1, createdAt: 1, _id: 1 })
//           .session(session);

//       if (pendingFees.length === 0) {
//         throw {
//           statusCode: 400,
//           message: feeComponentId
//             ? 'No outstanding balance found for the selected fee component'
//             : 'No outstanding fee ledger found for this student'
//         };
//       }

//       // 3. Calculate outstanding balance.
//       const totalOutstanding = pendingFees.reduce((total, fee) => {
//         return total + Math.round(
//           (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
//         );
//       }, 0) / 100;

//       if (paymentAmount > totalOutstanding) {
//         throw {
//           statusCode: 400,
//           message: `Payment exceeds outstanding balance of Rs. ${totalOutstanding}`
//         };
//       }

//       // 4. Generate receipt number.
//       const year = parsedPaymentDate.getFullYear();

//       const seq = await Sequence.getNextSequence(
//         `receipt_no_${year}`,
//         session
//       );

//       const receiptNo =
//         `RCPT-${year}-${String(seq).padStart(5, '0')}`;

//       // 5. Create payment record.
//       const [payment] = await Payment.create(
//         [{
//           student_id: actualStudentId,
//           amount: paymentAmount,
//           payment_date: parsedPaymentDate,
//           mode,
//           reference_no: reference_no || null,
//           receipt_no: receiptNo,
//           created_by: staffId
//         }],
//         { session }
//       );

//       // 6. Allocate payment.
//       let remainingAmount = Math.round(paymentAmount * 100);
//       const allocations = [];

//       for (const fee of pendingFees) {
//         if (remainingAmount <= 0) break;

//         const outstanding = Math.round(
//           (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
//         );

//         if (outstanding <= 0) continue;

//         const amountToApply = Math.min(
//           outstanding,
//           remainingAmount
//         );

//         fee.amount_paid = Math.round(
//           (Number(fee.amount_paid) * 100 + amountToApply)
//         ) / 100;

//         if (fee.amount_paid >= fee.amount_due) {
//           fee.status = 'paid';
//         } else {
//           fee.status = 'partial';
//         }

//         await fee.save({ session });

//         allocations.push({
//           payment_id: payment._id,
//           student_fee_id: fee._id,
//           amount: amountToApply / 100
//         });

//         remainingAmount -= amountToApply;
//       }

//       // 7. Ensure complete allocation.
//       if (remainingAmount !== 0) {
//         throw {
//           statusCode: 400,
//           message: 'Payment could not be fully allocated'
//         };
//       }

//       // 8. Save allocation records.
//       await PaymentAllocation.insertMany(
//         allocations,
//         { session }
//       );

//       // 9. Calculate overall student balance.
//       const updatedFees = await StudentFee.find({
//         student_id: actualStudentId
//       }).session(session);

//       const balanceAfterPaise = updatedFees.reduce(
//         (total, fee) => {
//           const outstanding = Math.round(
//             (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
//           );

//           return total + Math.max(0, outstanding);
//         },
//         0
//       );

//       const balanceAfter = balanceAfterPaise / 100;

//       // 10. Update payment balance.
//       payment.balance_after = balanceAfter;
//       await payment.save({ session });

//       // 11. Record audit log.
//       await auditService.logAction({
//         userId: staffId,
//         action: 'RECORD_PAYMENT',
//         entity: 'Payment',
//         entityId: payment._id,
//         oldValues: null,
//         newValues: {
//           student_id: actualStudentId,
//           amount: paymentAmount,
//           mode,
//           receipt_no: receiptNo,
//           balance_after: balanceAfter,
//           fee_component_id: feeComponentId || null,
//           allocations
//         },
//         ip,
//         session
//       });

//       result = {
//         payment,
//         allocations
//       };
//     });

//     return result;

//   } finally {
//     await session.endSession();
//   }
// };
exports.recordPayment = async (
  studentId,
  amount,
  mode,
  reference_no,
  staffId,
  paymentDate = new Date(),
  ip = null,
  feeComponentId = null
) => {
  const paymentAmount = Math.round(Number(amount) * 100) / 100;

  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw { statusCode: 400, message: 'Invalid student ID' };
  }

  if (!mongoose.Types.ObjectId.isValid(staffId)) {
    throw { statusCode: 400, message: 'Invalid staff ID' };
  }

  if (feeComponentId && !mongoose.Types.ObjectId.isValid(feeComponentId)) {
    throw { statusCode: 400, message: 'Invalid fee component ID' };
  }

  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw { statusCode: 400, message: 'Payment amount must be greater than zero' };
  }

  if (mode === 'card') {
    throw { statusCode: 400, message: 'Please select Credit Card or Debit Card' };
  }

  if (!['cash', 'upi', 'credit_card', 'debit_card', 'bank', 'cheque'].includes(mode)) {
    throw { statusCode: 400, message: 'Invalid payment mode' };
  }

  const parsedPaymentDate = new Date(paymentDate);

  if (Number.isNaN(parsedPaymentDate.getTime())) {
    throw { statusCode: 400, message: 'Invalid payment date' };
  }

  // ---- No-transaction version (works on standalone MongoDB) ----
  const touchedFees = []; // old values, used to undo if something fails
  let payment = null;

  try {
    // 1. Verify and resolve student.
    let student = await Student.findById(studentId);

    if (!student) {
      student = await Student.findOne({ user_id: studentId });
    }

    if (!student) {
      const feeRecord = await StudentFee.findById(studentId);
      if (feeRecord) {
        student = await Student.findById(feeRecord.student_id);
      }
    }

    if (!student) {
      throw { statusCode: 404, message: 'Student not found for the provided ID' };
    }

    const actualStudentId = student._id;

    // 2. Fetch outstanding fee records.
    const feeFilter = {
      student_id: actualStudentId,
      status: { $in: ['pending', 'partial'] }
    };

    if (feeComponentId) {
      feeFilter.fee_component_id = feeComponentId;
    }

    const pendingFees = await StudentFee.find(feeFilter).sort({
      due_date: 1,
      installment_number: 1,
      createdAt: 1,
      _id: 1
    });

    if (pendingFees.length === 0) {
      throw {
        statusCode: 400,
        message: feeComponentId
          ? 'No outstanding balance found for the selected fee component'
          : 'No outstanding fee ledger found for this student'
      };
    }

    // 3. Calculate outstanding balance.
    const totalOutstanding =
      pendingFees.reduce(
        (total, fee) =>
          total + Math.round((Number(fee.amount_due) - Number(fee.amount_paid)) * 100),
        0
      ) / 100;

    if (paymentAmount > totalOutstanding) {
      throw {
        statusCode: 400,
        message: `Payment exceeds outstanding balance of Rs. ${totalOutstanding}`
      };
    }

    // 4. Generate receipt number.
    const year = parsedPaymentDate.getFullYear();
    const seq = await Sequence.getNextSequence(`receipt_no_${year}`);
    const receiptNo = `RCPT-${year}-${String(seq).padStart(5, '0')}`;

    // 2% extra charge for credit card only (not debit card). Fee balance reduces only by paymentAmount.
    const cardCharge = mode === 'credit_card' ? Math.round(paymentAmount * 2) / 100 : 0;
    const totalAmount = Math.round((paymentAmount + cardCharge) * 100) / 100;

    // 5. Create payment record.
    payment = await Payment.create({
      student_id: actualStudentId,
      amount: paymentAmount,
      card_charge: cardCharge,
      total_amount: totalAmount,
      payment_date: parsedPaymentDate,
      mode,
      reference_no: reference_no || null,
      receipt_no: receiptNo,
      created_by: staffId
    });

    // 6. Allocate payment.
    let remainingAmount = Math.round(paymentAmount * 100);
    const allocations = [];

    for (const fee of pendingFees) {
      if (remainingAmount <= 0) break;

      const outstanding = Math.round(
        (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
      );

      if (outstanding <= 0) continue;

      const amountToApply = Math.min(outstanding, remainingAmount);

      // remember old values so we can undo
      touchedFees.push({
        id: fee._id,
        paid: fee.amount_paid,
        status: fee.status
      });

      fee.amount_paid =
        Math.round(Number(fee.amount_paid) * 100 + amountToApply) / 100;

      fee.status = fee.amount_paid >= fee.amount_due ? 'paid' : 'partial';

      await fee.save();

      allocations.push({
        payment_id: payment._id,
        student_fee_id: fee._id,
        amount: amountToApply / 100
      });

      remainingAmount -= amountToApply;
    }

    // 7. Ensure complete allocation.
    if (remainingAmount !== 0) {
      throw { statusCode: 400, message: 'Payment could not be fully allocated' };
    }

    // 8. Save allocation records.
    await PaymentAllocation.insertMany(allocations);

    // 9. Calculate overall student balance.
    const updatedFees = await StudentFee.find({ student_id: actualStudentId });

    const balanceAfter =
      updatedFees.reduce((total, fee) => {
        const outstanding = Math.round(
          (Number(fee.amount_due) - Number(fee.amount_paid)) * 100
        );
        return total + Math.max(0, outstanding);
      }, 0) / 100;

    // 10. Update payment balance.
    payment.balance_after = balanceAfter;
    await payment.save();

    // 11. Audit log (a failure here must NOT undo a successful payment)
    try {
      await auditService.logAction({
        userId: staffId,
        action: 'RECORD_PAYMENT',
        entity: 'Payment',
        entityId: payment._id,
        oldValues: null,
        newValues: {
          student_id: actualStudentId,
          amount: paymentAmount,
          card_charge: cardCharge,
          total_amount: totalAmount,
          mode,
          receipt_no: receiptNo,
          balance_after: balanceAfter,
          fee_component_id: feeComponentId || null,
          allocations
        },
        ip
      });
    } catch (auditErr) {
      console.error('AUDIT_LOG_FAILED (payment saved):', auditErr.message);
    }

    return { payment, allocations };

  } catch (err) {
    // ---- Manual rollback ----
    try {
      for (const t of touchedFees.reverse()) {
        await StudentFee.updateOne(
          { _id: t.id },
          { $set: { amount_paid: t.paid, status: t.status } }
        );
      }
      if (payment) {
        await PaymentAllocation.deleteMany({ payment_id: payment._id });
        await Payment.deleteOne({ _id: payment._id });
      }
    } catch (rollbackErr) {
      console.error('PAYMENT_ROLLBACK_FAILED:', rollbackErr);
    }
    throw err;
  }
};

// ================= 4. RECEIPT JSON DATA =================

exports.getReceiptData = async (paymentId) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw {
      statusCode: 400,
      message: 'Invalid payment ID'
    };
  }

  const payment = await Payment.findById(paymentId)
    .populate({
      path: 'student_id',
      select: 'student_id full_name email course_id batch_id',
      populate: [
        {
          path: 'course_id',
          select: 'name'
        },
        {
          path: 'batch_id',
          select: 'name'
        }
      ]
    });

  if (!payment) {
    throw {
      statusCode: 404,
      message: 'Payment not found'
    };
  }

  const student = payment.student_id;

  if (!student) {
    throw {
      statusCode: 404,
      message: 'Student details not found for this payment'
    };
  }

  const allocations = await PaymentAllocation.find({
    payment_id: payment._id
  }).populate('student_fee_id', 'fee_name');

  return {
    receipt_no: payment.receipt_no,
    payment_id: payment._id,
    payment_date: payment.payment_date,
    student: {
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email
    },
    course: student.course_id
      ? student.course_id.name
      : null,
    batch: student.batch_id
      ? student.batch_id.name
      : null,
    amount: payment.amount,
    card_charge: payment.card_charge || 0,
    total_amount: payment.total_amount ?? payment.amount,
    mode: payment.mode,
    reference_no: payment.reference_no,
    balance_after: payment.balance_after ?? null,
    status: payment.status,
    allocations: allocations.map(allocation => ({
      fee_name: allocation.student_fee_id
        ? allocation.student_fee_id.fee_name
        : null,
      amount: allocation.amount
    }))
  };
};


// ================= 5. RECEIPT PDF =================

exports.generateReceiptPDF = async (paymentId) => {
  const receipt = await exports.getReceiptData(paymentId);

  const doc = new PDFDocument({
    size: 'A4',
    margins: {
      top: 35,
      bottom: 35,
      left: 40,
      right: 40
    },
    bufferPages: true
  });

  const pageWidth = doc.page.width;
  const left = 40;
  const right = pageWidth - 40;
  const contentWidth = right - left;

  const formatAmount = (amount) =>
    `Rs. ${Number(amount || 0).toFixed(2)}`;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })
      : 'N/A';

  const drawLine = (y) => {
    doc
      .moveTo(left, y)
      .lineTo(right, y)
      .lineWidth(0.7)
      .strokeColor('#555555')
      .stroke();
  };

  const drawSectionTitle = (title, y) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#000000')
      .text(title, left + 8, y);

    drawLine(y + 20);

    return y + 30;
  };

  // OUTER RECEIPT BORDER
  doc
    .lineWidth(1.5)
    .strokeColor('#000000')
    .rect(left, 30, contentWidth, 780)
    .stroke();

  let y = 45;

  // COLLEGE HEADER
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#000000')
    .text("G.G. Foundation's", left, y, {
      width: contentWidth,
      align: 'center'
    });

  y += 18;

  doc
    .font('Helvetica-Bold')
    .fontSize(17)
    .text('SAHYADRI COLLEGE OF FIRE ENGINEERING', left, y, {
      width: contentWidth,
      align: 'center'
    });

  y += 23;

  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('AND SAFETY MANAGEMENT', left, y, {
      width: contentWidth,
      align: 'center'
    });

  y += 22;

  doc
    .font('Helvetica')
    .fontSize(9)
    .text('Nashik, Maharashtra', left, y, {
      width: contentWidth,
      align: 'center'
    });

  y += 22;

  drawLine(y);

  y += 12;

  // RECEIPT TITLE
  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('FEE RECEIPT', left, y, {
      width: contentWidth,
      align: 'center'
    });

  y += 28;

  drawLine(y);

  y += 12;

  // RECEIPT INFORMATION
  doc.fontSize(10).font('Helvetica');

  doc.text(`Receipt No.: ${receipt.receipt_no || 'N/A'}`, left + 8, y);
  doc.text(
    `Date: ${formatDate(receipt.payment_date)}`,
    right - 170,
    y
  );

  y += 20;

  const paymentStatus = String(receipt.status || 'completed').toUpperCase();

  doc
    .font('Helvetica-Bold')
    .fillColor(paymentStatus === 'CANCELLED' ? '#B00020' : '#000000')
    .text(`Payment Status: ${paymentStatus}`, left + 8, y);

  doc.fillColor('#000000');

  y += 25;

  // STUDENT DETAILS
  y = drawSectionTitle('STUDENT DETAILS', y);

  doc.font('Helvetica').fontSize(10);

  doc.text(`Student Name: ${receipt.student.full_name || 'N/A'}`, left + 8, y);
  y += 20;

  doc.text(`Student ID: ${receipt.student.student_id || 'N/A'}`, left + 8, y);
  y += 20;

  doc.text(`Course: ${receipt.course || 'N/A'}`, left + 8, y);
  y += 20;

  doc.text(`Batch: ${receipt.batch || 'N/A'}`, left + 8, y);
  y += 25;

  // PAYMENT DETAILS
  y = drawSectionTitle('PAYMENT DETAILS', y);

  doc.font('Helvetica').fontSize(10);

  doc.text(
    `Payment Mode: ${String(receipt.mode || 'N/A').replace(/_/g, ' ').toUpperCase()}`,
    left + 8,
    y
  );

  y += 20;

  if (receipt.reference_no) {
    doc.text(`Reference Number: ${receipt.reference_no}`, left + 8, y);
    y += 20;
  }

  y += 5;

  // FEE ALLOCATION TABLE
  y = drawSectionTitle('FEE PARTICULARS', y);

  const tableLeft = left + 8;
  const tableRight = right - 8;
  const tableWidth = tableRight - tableLeft;

  const feeColumnWidth = tableWidth * 0.68;
  const amountColumnWidth = tableWidth - feeColumnWidth;

  const rowHeight = 25;

  // TABLE HEADER
  doc
    .rect(tableLeft, y, tableWidth, rowHeight)
    .fillAndStroke('#EEEEEE', '#555555');

  doc
    .fillColor('#000000')
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Fee Particulars', tableLeft + 8, y + 7, {
      width: feeColumnWidth - 12
    });

  doc.text('Amount (Rs.)', tableLeft + feeColumnWidth + 5, y + 7, {
    width: amountColumnWidth - 10,
    align: 'right'
  });

  y += rowHeight;

  // TABLE ROWS
  const allocations = receipt.allocations || [];

  if (allocations.length === 0) {
    doc
      .rect(tableLeft, y, tableWidth, rowHeight)
      .stroke();

    doc
      .font('Helvetica')
      .fontSize(9)
      .text('Payment allocation details not available', tableLeft + 8, y + 7);

    y += rowHeight;
  } else {
    allocations.forEach((allocation) => {
      // Avoid writing outside the receipt page.
      if (y + rowHeight > 730) {
        doc.addPage();
        y = 50;
      }

      doc
        .rect(tableLeft, y, tableWidth, rowHeight)
        .stroke();

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#000000')
        .text(
          allocation.fee_name || 'Fee Component',
          tableLeft + 8,
          y + 7,
          {
            width: feeColumnWidth - 12
          }
        );

      doc.text(
        Number(allocation.amount || 0).toFixed(2),
        tableLeft + feeColumnWidth + 5,
        y + 7,
        {
          width: amountColumnWidth - 10,
          align: 'right'
        }
      );

      y += rowHeight;
    });
  }

  y += 15;

  // CARD CHARGE BREAKUP
  if (receipt.card_charge > 0) {
    doc.font('Helvetica').fontSize(10);
    doc.text(`Fee Amount: ${formatAmount(receipt.amount)}`, left + 8, y);
    y += 18;
    doc.text(`Credit Card Charge (2%): ${formatAmount(receipt.card_charge)}`, left + 8, y);
    y += 22;
  }

  // TOTAL AMOUNT
  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('TOTAL AMOUNT RECEIVED:', left + 8, y);

  doc.text(
    formatAmount(receipt.total_amount),
    right - 160,
    y,
    {
      width: 150,
      align: 'right'
    }
  );

  y += 30;

  // AMOUNT IN WORDS
  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('Amount in Words:', left + 8, y);

  y += 17;

  doc
    .font('Helvetica')
    .fontSize(10)
    .text(numberToWords(receipt.total_amount), left + 8, y, {
      width: contentWidth - 20
    });

  y += 35;

  // CANCELLED PAYMENT INFORMATION
  if (paymentStatus === 'CANCELLED') {
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#B00020')
      .text('CANCELLED PAYMENT - NOT VALID FOR PAYMENT PROOF', left + 8, y, {
        width: contentWidth - 16,
        align: 'center'
      });

    doc.fillColor('#000000');
    y += 25;
  }

  // SIGNATURE AREA
  const signatureY = Math.max(y + 35, 700);

  drawLine(signatureY);

  doc
    .font('Helvetica')
    .fontSize(9)
    .text('Student Signature', left + 15, signatureY + 12);

  doc.text(
    'Authorized Signature',
    right - 150,
    signatureY + 12,
    {
      width: 135,
      align: 'center'
    }
  );

  // FOOTER
  doc
    .font('Helvetica-Oblique')
    .fontSize(8)
    .fillColor('#555555')
    .text(
      'This is a computer-generated receipt.',
      left,
      780,
      {
        width: contentWidth,
        align: 'center'
      }
    );

  doc.end();

  return doc;
};

// ================= 6. PENDING FEES LIST =================

// exports.getPendingFeesList = async () => {
//   const fees = await StudentFee.find({
//     status: { $ne: 'paid' }
//   })
//     .populate('student_id', 'full_name phone student_id')
//     .populate('course_id', 'name');

//   return fees.filter(fee => fee.student_id !== null);
// };
exports.getPendingFeesList = async () => {
  const fees = await StudentFee.find({
    status: { $ne: 'paid' }
  })
    .sort({ createdAt: -1, _id: -1 })   // ✅ ADD THIS: newest first
    .populate('student_id', 'full_name phone student_id')
    .populate('course_id', 'name');

  return fees.filter(fee => fee.student_id !== null);
};

// ================= 7. CANCEL PAYMENT =================

exports.cancelPayment = async (
  paymentId,
  reason,
  adminId,
  ip = null
) => {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw { statusCode: 400, message: 'Invalid payment ID' };
  }

  if (!mongoose.Types.ObjectId.isValid(adminId)) {
    throw { statusCode: 400, message: 'Invalid admin ID' };
  }

  if (typeof reason !== 'string' || !reason.trim()) {
    throw { statusCode: 400, message: 'Cancellation reason is required' };
  }

  // ---- No-transaction version (works on standalone MongoDB) ----
  const touchedFees = [];      // old values, used to undo if something fails
  let paymentClaimed = false;  // true once we flip the payment to 'cancelled'
  let originalPayment = null;

  try {
    // 1. Fetch payment.
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw { statusCode: 404, message: 'Payment not found' };
    }

    if (payment.status === 'cancelled') {
      throw { statusCode: 409, message: 'Payment is already cancelled' };
    }

    originalPayment = {
      status: payment.status,
      amount: payment.amount,
      receipt_no: payment.receipt_no
    };

    // 2. Fetch exact payment allocations.
    const allocations = await PaymentAllocation.find({
      payment_id: payment._id
    });

    if (allocations.length === 0) {
      throw {
        statusCode: 409,
        message: 'Payment allocations not found. Cancellation requires manual reconciliation.'
      };
    }

    // 3. Verify allocation total.
    const allocatedPaise = allocations.reduce(
      (total, allocation) =>
        total + Math.round(Number(allocation.amount) * 100),
      0
    );

    const paymentPaise = Math.round(Number(payment.amount) * 100);

    if (allocatedPaise !== paymentPaise) {
      throw {
        statusCode: 409,
        message: 'Payment allocation total does not match payment amount'
      };
    }

    // 4. Validate ALL reversals first (no writes yet).
    const plan = [];

    for (const allocation of allocations) {
      const fee = await StudentFee.findById(allocation.student_fee_id);

      if (!fee) {
        throw {
          statusCode: 409,
          message: `Fee ledger record not found for allocation ${allocation._id}`
        };
      }

      if (fee.student_id.toString() !== payment.student_id.toString()) {
        throw {
          statusCode: 409,
          message: 'Payment allocation belongs to a different student'
        };
      }

      const feePaidPaise = Math.round(Number(fee.amount_paid) * 100);
      const allocationPaise = Math.round(Number(allocation.amount) * 100);

      if (feePaidPaise < allocationPaise) {
        throw {
          statusCode: 409,
          message: `Cannot reverse allocation for ${fee.fee_name}: paid amount is insufficient`
        };
      }

      plan.push({ fee, allocationPaise });
    }

    // 5. Claim the payment atomically (stops two admins cancelling it at once).
    const claimed = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: 'cancelled' } },
      {
        $set: {
          status: 'cancelled',
          cancel_reason: reason.trim(),
          cancelled_by: adminId
        }
      },
      { new: true }
    );

    if (!claimed) {
      throw { statusCode: 409, message: 'Payment is already cancelled' };
    }

    paymentClaimed = true;

    // 6. Reverse allocations.
    const reversedAllocations = [];

    for (const { fee, allocationPaise } of plan) {
      // remember old values so we can undo
      touchedFees.push({
        id: fee._id,
        paid: fee.amount_paid,
        status: fee.status
      });

      const feePaidPaise = Math.round(Number(fee.amount_paid) * 100);
      fee.amount_paid = (feePaidPaise - allocationPaise) / 100;

      if (fee.amount_paid <= 0) {
        fee.amount_paid = 0;
        fee.status = 'pending';
      } else if (fee.amount_paid >= fee.amount_due) {
        fee.status = 'paid';
      } else {
        fee.status = 'partial';
      }

      await fee.save();

      reversedAllocations.push({
        student_fee_id: fee._id,
        fee_name: fee.fee_name,
        reversed_amount: allocationPaise / 100,
        remaining_paid: fee.amount_paid,
        status: fee.status
      });
    }

    // 7. Audit log (a failure here must NOT undo a successful cancellation)
    try {
      await auditService.logAction({
        userId: adminId,
        action: 'CANCEL_PAYMENT',
        entity: 'Payment',
        entityId: claimed._id,
        oldValues: originalPayment,
        newValues: {
          status: 'cancelled',
          amount: claimed.amount,
          receipt_no: claimed.receipt_no,
          reason: reason.trim(),
          reversed_allocations: reversedAllocations
        },
        ip
      });
    } catch (auditErr) {
      console.error('AUDIT_LOG_FAILED (payment cancelled):', auditErr.message);
    }

    return {
      payment_id: claimed._id,
      receipt_no: claimed.receipt_no,
      status: claimed.status,
      cancel_reason: claimed.cancel_reason,
      reversed_allocations: reversedAllocations,
      message: 'Payment cancelled and original allocations reversed successfully'
    };

  } catch (err) {
    // ---- Manual rollback ----
    try {
      for (const t of touchedFees.reverse()) {
        await StudentFee.updateOne(
          { _id: t.id },
          { $set: { amount_paid: t.paid, status: t.status } }
        );
      }

      if (paymentClaimed) {
        await Payment.updateOne(
          { _id: paymentId },
          {
            $set: { status: 'active', cancel_reason: null, cancelled_by: null }
          }
        );
      }
    } catch (rollbackErr) {
      console.error('CANCEL_ROLLBACK_FAILED:', rollbackErr);
    }
    throw err;
  }
};

// ================= 8. EDIT FEE LEDGER =================

exports.updateFeeLedger = async (feeId, updateData, adminId, ip = null) => {
  if (!mongoose.Types.ObjectId.isValid(feeId)) {
    throw { statusCode: 400, message: 'Invalid fee record ID' };
  }

  const fee = await StudentFee.findById(feeId);

  if (!fee) {
    throw { statusCode: 404, message: 'Fee ledger record not found' };
  }

  const oldValues = fee.toObject();

  // ✅ ADDED: allow editing fee name
  if (updateData.fee_name !== undefined) {
    fee.fee_name = String(updateData.fee_name).trim();
  }

  // ✅ ADDED: allow editing original_amount
  if (updateData.original_amount !== undefined) {
    fee.original_amount = Number(updateData.original_amount);
  }

  // Concession is allowed only on tuition fees
  if (Number(updateData.concession_amount) > 0 && !isTuition(fee.fee_name)) {
    throw { statusCode: 400, message: 'Concession is allowed only on tuition fees' };
  }

  // ✅ ADDED: allow editing concession_amount
  if (updateData.concession_amount !== undefined) {
    fee.concession_amount = Number(updateData.concession_amount);
  }

  // ✅ ADDED: allow editing concession_reason
  if (updateData.concession_reason !== undefined) {
    fee.concession_reason = updateData.concession_reason;
  }

  // ✅ ADDED: allow editing concession_id
  if (updateData.concession_id !== undefined) {
    fee.concession_id = updateData.concession_id;
  }

  // 1. Update Amount Due (with safety checks)
  if (updateData.amount_due !== undefined) {
    const newAmountDue = Number(updateData.amount_due);

    if (newAmountDue < fee.amount_paid) {
      throw {
        statusCode: 400,
        message: `Amount due (${newAmountDue}) cannot be less than the amount already paid (${fee.amount_paid}).`
      };
    }
    fee.amount_due = newAmountDue;
  } else if (
    updateData.original_amount !== undefined ||
    updateData.concession_amount !== undefined
  ) {
    // ✅ ADDED: auto-derive amount_due when only gross/concession changed
    const derivedDue = Math.round(
      (Number(fee.original_amount || 0) - Number(fee.concession_amount || 0)) * 100
    ) / 100;

    if (derivedDue < fee.amount_paid) {
      throw {
        statusCode: 400,
        message: `Derived amount due (${derivedDue}) cannot be less than the amount already paid (${fee.amount_paid}).`
      };
    }
    fee.amount_due = derivedDue;
  }

  // 2. Update Due Date
  if (updateData.due_date !== undefined) {
    fee.due_date = updateData.due_date;
  }

  // 3. Update Required for Exam status
  if (updateData.required_for_exam !== undefined) {
    fee.required_for_exam = updateData.required_for_exam;
  }

  // 4. Recalculate Status automatically based on new amounts
  if (fee.amount_paid >= fee.amount_due) {
    fee.status = 'paid';
  } else if (fee.amount_paid > 0) {
    fee.status = 'partial';
  } else {
    fee.status = 'pending';
  }

  fee.updated_by = adminId;
  await fee.save();

  // 5. Audit Log
  await auditService.logAction({
    userId: adminId,
    action: 'UPDATE_FEE_LEDGER',
    entity: 'StudentFee',
    entityId: fee._id,
    oldValues,
    newValues: fee.toObject(),
    ip,
  });

  return fee;
};

// // ================= 9. EDIT STUDENT TOTAL FEE (Super Admin) =================
// // Changes the student's total fee by spreading the difference across the
// // unpaid, non-surcharge ledger rows (proportional to what is still pending).
// // Paid amounts are never touched.
// exports.updateStudentTotalFee = async (studentId, newTotalFee, reason, adminId, ip = null) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw { statusCode: 400, message: 'Invalid student ID' };
//   }

//   const newTotal = Number(newTotalFee);
//   if (!Number.isFinite(newTotal) || newTotal < 0) {
//     throw { statusCode: 400, message: 'Total fee must be a valid non-negative number' };
//   }

//   const toPaise = (n) => Math.round(Number(n || 0) * 100);

//   const session = await mongoose.startSession();
//   let result;
//   let auditPayload;

//   try {
//     await session.withTransaction(async () => {
//       const fees = await StudentFee.find({ student_id: studentId })
//         .sort({ due_date: 1, installment_number: 1 })
//         .session(session);

//       if (!fees.length) {
//         throw { statusCode: 404, message: 'No fee records found for this student' };
//       }

//       const oldValues = fees.map((f) => ({
//         _id: f._id,
//         fee_name: f.fee_name,
//         installment_number: f.installment_number,
//         amount_due: f.amount_due,
//         status: f.status,
//       }));

//       const currentPaise = fees.reduce((s, f) => s + toPaise(f.amount_due), 0);
//       const paidPaise = fees.reduce((s, f) => s + toPaise(f.amount_paid), 0);
//       const newPaise = toPaise(newTotal);

//       if (newPaise < paidPaise) {
//         throw {
//           statusCode: 400,
//           message: `Total fee (${newTotal}) cannot be less than the amount already paid (${paidPaise / 100}).`,
//         };
//       }

//       const diff = newPaise - currentPaise;
//       if (diff === 0) {
//         throw { statusCode: 400, message: 'New total fee is the same as the current total fee' };
//       }

//       // Rows that can absorb the change: not a surcharge, not fully paid
//       const pendingOf = (f) => toPaise(f.amount_due) - toPaise(f.amount_paid);
//       const editable = fees.filter((f) => !f.is_surcharge && pendingOf(f) > 0);

//       if (!editable.length) {
//         throw {
//           statusCode: 409,
//           message: 'No unpaid fee rows available to adjust. Use the ledger edit for a specific row.',
//         };
//       }

//       const pendingSum = editable.reduce((s, f) => s + pendingOf(f), 0);

//       if (diff < 0 && Math.abs(diff) > pendingSum) {
//         throw {
//           statusCode: 400,
//           message: 'Reduction is more than the unpaid balance of editable rows.',
//         };
//       }

//       // Proportional split (in paise)
//       const shares = editable.map((f) => Math.trunc((diff * pendingOf(f)) / pendingSum));
//       let remainder = diff - shares.reduce((s, x) => s + x, 0);
//       const step = remainder > 0 ? 1 : -1;

//       // Hand out leftover paise one by one, without making any row's pending negative
//       let guard = 0;
//       while (remainder !== 0 && guard < 100000) {
//         for (let i = 0; i < editable.length && remainder !== 0; i++) {
//           if (pendingOf(editable[i]) + shares[i] + step >= 0) {
//             shares[i] += step;
//             remainder -= step;
//           }
//         }
//         guard++;
//       }

//       // Apply
//       for (let i = 0; i < editable.length; i++) {
//         const f = editable[i];
//         f.amount_due = (toPaise(f.amount_due) + shares[i]) / 100;

//         if (toPaise(f.amount_paid) >= toPaise(f.amount_due)) f.status = 'paid';
//         else if (toPaise(f.amount_paid) > 0) f.status = 'partial';
//         else f.status = 'pending';

//         f.updated_by = adminId;
//         await f.save({ session });
//       }

//       result = {
//         student_id: studentId,
//         old_total_fee: currentPaise / 100,
//         new_total_fee: newPaise / 100,
//         total_paid: paidPaise / 100,
//         pending: (newPaise - paidPaise) / 100,
//         rows_updated: editable.length,
//       };

//       auditPayload = {
//         oldValues,
//         newValues: {
//           total_fee: newPaise / 100,
//           reason,
//           rows: editable.map((f) => ({ _id: f._id, amount_due: f.amount_due, status: f.status })),
//         },
//       };
//     });
//   } finally {
//     await session.endSession();
//   }

//   // Audit log (after the transaction commits)
//   await auditService.logAction({
//     userId: adminId,
//     action: 'UPDATE_STUDENT_TOTAL_FEE',
//     entity: 'StudentFee',
//     entityId: studentId,
//     oldValues: auditPayload.oldValues,
//     newValues: auditPayload.newValues,
//     ip,
//   });

//   return result;
// };
exports.updateStudentTotalFee = async (studentId, newTotalFee, reason, adminId, ip = null) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw { statusCode: 400, message: 'Invalid student ID' };
  }

  const newTotal = Number(newTotalFee);
  if (!Number.isFinite(newTotal) || newTotal < 0) {
    throw { statusCode: 400, message: 'Total fee must be a valid non-negative number' };
  }

  const toPaise = (n) => Math.round(Number(n || 0) * 100);

  // ---- No-transaction version (works on standalone MongoDB) ----
  const touched = []; // old values, used to undo if a save fails midway

  try {
    const fees = await StudentFee.find({ student_id: studentId }).sort({
      due_date: 1,
      installment_number: 1,
    });

    if (!fees.length) {
      throw { statusCode: 404, message: 'No fee records found for this student' };
    }

    const oldValues = fees.map((f) => ({
      _id: f._id,
      fee_name: f.fee_name,
      installment_number: f.installment_number,
      amount_due: f.amount_due,
      original_amount: f.original_amount,
      status: f.status,
    }));

    const currentPaise = fees.reduce((s, f) => s + toPaise(f.amount_due), 0);
    const paidPaise = fees.reduce((s, f) => s + toPaise(f.amount_paid), 0);
    const newPaise = toPaise(newTotal);

    if (newPaise < paidPaise) {
      throw {
        statusCode: 400,
        message: `Total fee (${newTotal}) cannot be less than the amount already paid (${paidPaise / 100}).`,
      };
    }

    const diff = newPaise - currentPaise;
    if (diff === 0) {
      throw { statusCode: 400, message: 'New total fee is the same as the current total fee' };
    }

    // Rows that can absorb the change: not a surcharge, not fully paid
    const pendingOf = (f) => toPaise(f.amount_due) - toPaise(f.amount_paid);
    const editable = fees.filter((f) => !f.is_surcharge && pendingOf(f) > 0);

    if (!editable.length) {
      throw {
        statusCode: 409,
        message: 'No unpaid fee rows available to adjust. Use the ledger edit for a specific row.',
      };
    }

    const pendingSum = editable.reduce((s, f) => s + pendingOf(f), 0);

    if (diff < 0 && Math.abs(diff) > pendingSum) {
      throw {
        statusCode: 400,
        message: 'Reduction is more than the unpaid balance of editable rows.',
      };
    }

    // Proportional split (in paise)
    const shares = editable.map((f) => Math.trunc((diff * pendingOf(f)) / pendingSum));
    let remainder = diff - shares.reduce((s, x) => s + x, 0);
    const step = remainder > 0 ? 1 : -1;

    // Hand out leftover paise one by one, without making any row's pending negative
    let guard = 0;
    while (remainder !== 0 && guard < 100000) {
      for (let i = 0; i < editable.length && remainder !== 0; i++) {
        if (pendingOf(editable[i]) + shares[i] + step >= 0) {
          shares[i] += step;
          remainder -= step;
        }
      }
      guard++;
    }

    // Apply. Concession is kept as is; original_amount moves by the same share
    // so that original_amount - concession_amount stays equal to amount_due.
    for (let i = 0; i < editable.length; i++) {
      const f = editable[i];

      touched.push({
        id: f._id,
        amount_due: f.amount_due,
        original_amount: f.original_amount,
        status: f.status,
        updated_by: f.updated_by,
      });

      f.amount_due = (toPaise(f.amount_due) + shares[i]) / 100;
      f.original_amount = (toPaise(f.original_amount) + shares[i]) / 100;

      if (toPaise(f.amount_paid) >= toPaise(f.amount_due)) f.status = 'paid';
      else if (toPaise(f.amount_paid) > 0) f.status = 'partial';
      else f.status = 'pending';

      f.updated_by = adminId;
      await f.save();
    }

    const result = {
      student_id: studentId,
      old_total_fee: currentPaise / 100,
      new_total_fee: newPaise / 100,
      total_paid: paidPaise / 100,
      pending: (newPaise - paidPaise) / 100,
      rows_updated: editable.length,
    };

    // Audit log (a failure here must NOT undo a successful update)
    try {
      await auditService.logAction({
        userId: adminId,
        action: 'UPDATE_STUDENT_TOTAL_FEE',
        entity: 'StudentFee',
        entityId: studentId,
        oldValues,
        newValues: {
          total_fee: newPaise / 100,
          reason,
          rows: editable.map((f) => ({
            _id: f._id,
            amount_due: f.amount_due,
            original_amount: f.original_amount,
            status: f.status,
          })),
        },
        ip,
      });
    } catch (auditErr) {
      console.error('AUDIT_LOG_FAILED (total fee updated):', auditErr.message);
    }

    return result;
  } catch (err) {
    // ---- Manual rollback ----
    try {
      for (const t of touched.reverse()) {
        await StudentFee.updateOne(
          { _id: t.id },
          {
            $set: {
              amount_due: t.amount_due,
              original_amount: t.original_amount,
              status: t.status,
              updated_by: t.updated_by,
            },
          }
        );
      }
    } catch (rollbackErr) {
      console.error('TOTAL_FEE_ROLLBACK_FAILED:', rollbackErr);
    }
    throw err;
  }
};