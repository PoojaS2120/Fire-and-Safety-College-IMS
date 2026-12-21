// // // const mongoose = require('mongoose');
// // // const Student = require('../../students/models/Student');
// // // const StudentFee = require('../models/StudentFee');
// // // const FeeComponent = require('../../courses/models/FeeComponent');
// // // const ConcessionMaster = require('../models/ConcessionMaster');
// // // const auditService = require('../../audit/services/auditService');

// // // const MAX_INSTALLMENTS = 4;

// // // // ----------------------------------------------------------------
// // // // Helpers
// // // // ----------------------------------------------------------------
// // // const createError = (statusCode, message) => {
// // //   const err = new Error(message);
// // //   err.statusCode = statusCode;
// // //   return err;
// // // };

// // // const round2 = (n) => Math.round(n * 100) / 100;

// // // const distribute = (total, weights) => {
// // //   const n = weights.length;
// // //   const totalP = Math.round(total * 100);
// // //   if (n <= 1) return [totalP / 100];

// // //   const sumW = weights.reduce((s, w) => s + Number(w || 0), 0);
// // //   const equal = !(sumW > 0);
// // //   const parts = [];
// // //   let used = 0;
// // //   for (let i = 0; i < n - 1; i++) {
// // //     const share = equal ? 1 / n : Number(weights[i] || 0) / sumW;
// // //     const p = Math.round(totalP * share);
// // //     parts.push(p);
// // //     used += p;
// // //   }
// // //   parts.push(totalP - used);
// // //   return parts.map((p) => p / 100);
// // // };

// // // const computeConcessionAmount = (baseAmount, concession) => {
// // //   if (!concession) return 0;
// // //   return concession.type === 'percentage'
// // //     ? round2((baseAmount * concession.value) / 100)
// // //     : round2(Math.min(concession.value, baseAmount));
// // // };

// // // const isApplicable = (concession, feeComponentId) => {
// // //   if (!concession) return false;
// // //   if (concession.applicable_to === 'all_fees') return true;
// // //   return (
// // //     Array.isArray(concession.specific_fee_ids) &&
// // //     concession.specific_fee_ids.some((id) => String(id) === String(feeComponentId))
// // //   );
// // // };

// // // const statusFor = (due, paid) => {
// // //   if (paid >= due) return 'paid';
// // //   if (paid > 0) return 'partial';
// // //   return 'pending';
// // // };

// // // const addMonthsUTC = (date, n) => {
// // //   const d = new Date(date);
// // //   d.setUTCMonth(d.getUTCMonth() + n);
// // //   return d;
// // // };

// // // const todayUTC = () => {
// // //   const t = new Date();
// // //   return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
// // // };

// // // // ----------------------------------------------------------------
// // // // Build + validate the payment schedule
// // // // ----------------------------------------------------------------
// // // const buildSchedule = (options, grossTotal) => {
// // //   if (Array.isArray(options.installments) && options.installments.length > 0) {
// // //     const list = options.installments;
// // //     if (list.length > MAX_INSTALLMENTS) {
// // //       throw createError(400, `Maximum ${MAX_INSTALLMENTS} installments allowed.`);
// // //     }
// // //     const schedule = list.map((r, i) => {
// // //       const due = new Date(r.due_date || r.date);
// // //       const amount = round2(Number(r.amount));
// // //       if (Number.isNaN(due.getTime())) {
// // //         throw createError(400, `Installment ${i + 1}: due date is invalid.`);
// // //       }
// // //       if (!(amount > 0)) {
// // //         throw createError(400, `Installment ${i + 1}: amount must be greater than 0.`);
// // //       }
// // //       return { due_date: due, amount };
// // //     });

// // //     for (let i = 1; i < schedule.length; i++) {
// // //       if (schedule[i].due_date <= schedule[i - 1].due_date) {
// // //         throw createError(400, `Installment ${i + 1}: due date must be after installment ${i}.`);
// // //       }
// // //     }

// // //     const sum = round2(schedule.reduce((s, r) => s + r.amount, 0));
// // //     if (Math.abs(sum - grossTotal) > 0.01) {
// // //       throw createError(
// // //         400,
// // //         `Installment amounts (${sum}) must equal the total (${grossTotal}).`
// // //       );
// // //     }
// // //     return schedule;
// // //   }

// // //   const n = Math.max(1, Math.min(MAX_INSTALLMENTS, parseInt(options.number_of_installments, 10) || 1));
// // //   const start = options.start_date ? new Date(options.start_date) : todayUTC();
// // //   if (Number.isNaN(start.getTime())) {
// // //     throw createError(400, 'start_date is invalid.');
// // //   }

// // //   const amounts = distribute(grossTotal, new Array(n).fill(1));
// // //   const schedule = [];
// // //   for (let i = 0; i < n; i++) {
// // //     schedule.push({ due_date: addMonthsUTC(start, i), amount: amounts[i] });
// // //   }
// // //   return schedule;
// // // };

// // // // ----------------------------------------------------------------
// // // // Generate installments for one student
// // // // ----------------------------------------------------------------
// // // exports.generateWithInstallments = async (
// // //   studentId,
// // //   courseId,
// // //   options = {},
// // //   adminId = null,
// // //   ip = null
// // // ) => {
// // //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// // //     throw createError(400, 'Invalid student ID.');
// // //   }
// // //   if (!mongoose.Types.ObjectId.isValid(courseId)) {
// // //     throw createError(400, 'Invalid course ID.');
// // //   }

// // //     const student = await Student.findById(studentId);
// // //   if (!student) throw createError(404, 'Student not found.');

// // //   // ✅ FIXED: Auto-move them to the fees stage if they aren't there yet
// // //   if (student.lifecycle_stage === 'admission' || student.lifecycle_stage === 'documents') {
// // //     student.lifecycle_stage = 'fees';
// // //     student.stage_status = 'in_progress';
// // //     await student.save();
// // //   }

// // //   const components = await FeeComponent.find({
// // //     course_id: courseId,
// // //     status: 'active',
// // //   });

// // //   if (components.length === 0) {
// // //     throw createError(400, 'No active fee components for this course.');
// // //   }

// // //   // 🚨 THE FIX: Delete the existing 1-time fee rows before creating installments
// // //   await StudentFee.deleteMany({
// // //     student_id: studentId,
// // //     course_id: courseId,
// // //     amount_paid: 0 // Safety: we only delete fees that have NOT been paid yet
// // //   });

// // //   let concession = null;
// // //   if (options.concession_id) {
// // //     if (!mongoose.Types.ObjectId.isValid(options.concession_id)) {
// // //       throw createError(400, 'Invalid concession ID.');
// // //     }
// // //     concession = await ConcessionMaster.findById(options.concession_id);
// // //     if (!concession || concession.status !== 'active') {
// // //       throw createError(404, 'Concession not found or inactive.');
// // //     }
// // //   }

// // //   // Build rows grouped per component
// // //   const allRows = [];

// // //   for (const comp of components) {
// // //     // Base amount (full fee for this component)
// // //    const baseAmount = round2(Number(comp.one_time_amount)); // ✅ Fixed field name
// // //     // Concession for this component (if applicable)
// // //     const concessionAmount = isApplicable(concession, comp._id)
// // //       ? computeConcessionAmount(baseAmount, concession)
// // //       : 0;

// // //     // Net total after concession
// // //     const netTotal = round2(baseAmount - concessionAmount);

// // //     // Build schedule
// // //     const schedule = buildSchedule(options, netTotal);

// // //     // Create one row per installment
// // //     schedule.forEach((s, idx) => {
// // //       allRows.push({
// // //         student_id: studentId,
// // //         course_id: courseId,
// // //         fee_component_id: comp._id,
// // //         fee_name: comp.name,

// // //         // Only store original/concession ON INSTALLMENT 1 (keep later rows 0)
// // //         original_amount: idx === 0 ? baseAmount : 0,
// // //         concession_id: idx === 0 ? (concession ? concession._id : null) : null,
// // //         concession_amount: idx === 0 ? concessionAmount : 0,
// // //         concession_reason: idx === 0 ? (concession ? concession.name : null) : null,

// // //         amount_due: s.amount,
// // //         amount_paid: 0,

// // //         installment_number: idx + 1,
// // //         total_installments: schedule.length,

// // //         due_date: s.due_date,
// // //         required_for_exam: comp.required_for_exam,
// // //         status: 'pending',
// // //       });
// // //     });
// // //   }

// // //   await StudentFee.insertMany(allRows);

// // //   // Audit log
// // //   if (adminId) {
// // //     await auditService.logAction({
// // //       userId: adminId,
// // //       action: 'GENERATE_FEE_LEDGER',
// // //       entity: 'StudentFee',
// // //       entityId: studentId,
// // //       oldValues: null,
// // //       newValues: {
// // //         student_id: studentId,
// // //         course_id: courseId,
// // //         total_rows: allRows.length,
// // //         concession_id: concession ? concession._id : null,
// // //       },
// // //       ip,
// // //     });
// // //   }

// // //   return StudentFee.find({ student_id: studentId, course_id: courseId })
// // //     .sort({ fee_component_id: 1, installment_number: 1 });
// // // };

// // // // ----------------------------------------------------------------
// // // // Summary — reads original/concession from installment 1 only
// // // // ----------------------------------------------------------------
// // // exports.getInstallmentSummary = async (studentId) => {
// // //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// // //     throw createError(400, 'Invalid student ID.');
// // //   }

// // //   const fees = await StudentFee.find({ student_id: studentId })
// // //     .populate('course_id', 'name')
// // //     .populate('concession_id', 'name code')
// // //     .sort({ fee_component_id: 1, installment_number: 1 });

// // //   if (!fees || fees.length === 0) {
// // //     throw createError(404, 'No fee records found for this student.');
// // //   }

// // //   // Group by component
// // //   const grouped = {};
// // //   fees.forEach((fee) => {
// // //     const key = String(fee.fee_component_id);
// // //     if (!grouped[key]) {
// // //       grouped[key] = {
// // //         fee_component_id: fee.fee_component_id,
// // //         fee_name: fee.fee_name,
// // //         course: fee.course_id ? fee.course_id.name : null,
// // //         original_amount: 0,
// // //         concession_amount: 0,
// // //         concession_name: null,
// // //         total_installments: fee.total_installments,
// // //         installments: [],
// // //       };
// // //     }

// // //     // original/concession stored on installment 1 only
// // //     if (fee.installment_number === 1) {
// // //       grouped[key].original_amount = fee.original_amount || 0;
// // //       grouped[key].concession_amount = fee.concession_amount || 0;
// // //       grouped[key].concession_name = fee.concession_id ? fee.concession_id.name : null;
// // //     }

// // //     grouped[key].installments.push({
// // //       _id: fee._id,
// // //       installment_number: fee.installment_number,
// // //       amount_due: fee.amount_due,
// // //       amount_paid: fee.amount_paid,
// // //       balance: Math.max(0, round2(fee.amount_due - fee.amount_paid)),
// // //       due_date: fee.due_date,
// // //       status: fee.status,
// // //       required_for_exam: fee.required_for_exam,
// // //     });
// // //   });

// // //   // Totals across all components
// // //   let totalOriginal = 0;
// // //   let totalConcession = 0;
// // //   let totalDue = 0;
// // //   let totalPaid = 0;

// // //   const componentSummaries = Object.values(grouped).map((c) => {
// // //     const cDue = c.installments.reduce((s, i) => s + i.amount_due, 0);
// // //     const cPaid = c.installments.reduce((s, i) => s + i.amount_paid, 0);
// // //     const cBalance = Math.max(0, round2(cDue - cPaid));

// // //     totalOriginal += c.original_amount;
// // //     totalConcession += c.concession_amount;
// // //     totalDue += cDue;
// // //     totalPaid += cPaid;

// // //     return {
// // //       ...c,
// // //       component_due: round2(cDue),
// // //       component_paid: round2(cPaid),
// // //       component_balance: cBalance,
// // //     };
// // //   });

// // //   return {
// // //     student_id: studentId,
// // //     totals: {
// // //       original: round2(totalOriginal),
// // //       concession: round2(totalConcession),
// // //       due: round2(totalDue),
// // //       paid: round2(totalPaid),
// // //       balance: Math.max(0, round2(totalDue - totalPaid)),
// // //     },
// // //     components: componentSummaries,
// // //   };
// // // };

// // // // ----------------------------------------------------------------
// // // // Apply concession to ONE student
// // // // ----------------------------------------------------------------
// // // exports.applyConcession = async (studentId, concessionId, adminId, ip = null) => {
// // //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// // //     throw createError(400, 'Invalid student ID.');
// // //   }
// // //   if (!mongoose.Types.ObjectId.isValid(concessionId)) {
// // //     throw createError(400, 'Invalid concession ID.');
// // //   }

// // //     const student = await Student.findById(studentId);
// // //   if (!student) throw createError(404, 'Student not found.');

// // //   const concession = await ConcessionMaster.findById(concessionId);
// // //   if (!concession || concession.status !== 'active') {
// // //     throw createError(404, 'Concession not found or inactive.');
// // //   }

// // //   // Old-student check
// // //   if (concession.concession_type === 'old_student' && student.admission_type !== 'old') {
// // //     throw createError(400, 'Old Student concession can only be applied to re-enrolling students.');
// // //   }

// // //   // Block if any payment is made
// // //   const paid = await StudentFee.findOne({ student_id: studentId, amount_paid: { $gt: 0 } });
// // //   if (paid) {
// // //     throw createError(400, 'Cannot apply concession after payment has been made.');
// // //   }

// // //   // Fetch pending fees grouped by component
// // //   const fees = await StudentFee.find({
// // //     student_id: studentId,
// // //     status: { $in: ['pending', 'partial'] },
// // //   }).sort({ fee_component_id: 1, installment_number: 1 });

// // //   if (fees.length === 0) {
// // //     throw createError(400, 'No pending fees to apply concession to.');
// // //   }

// // //   // Group by component
// // //   const grouped = {};
// // //   fees.forEach((f) => {
// // //     const key = String(f.fee_component_id);
// // //     if (!grouped[key]) grouped[key] = [];
// // //     grouped[key].push(f);
// // //   });

// // //   // Apply concession per component
// // //   let updatedCount = 0;

// // //   for (const [compId, rows] of Object.entries(grouped)) {
// // //     if (!isApplicable(concession, compId)) continue;

// // //     const first = rows[0];

// // //     // Base (original) amount = amount_due on installment 1 * total_installments
// // //     const baseAmount = round2(first.amount_due * first.total_installments);

// // //     // Compute concession for this component
// // //     const concessionAmount = computeConcessionAmount(baseAmount, concession);
// // //     const netTotal = round2(baseAmount - concessionAmount);

// // //     // Distribute net across installments
// // //     const weights = rows.map((r) => r.amount_due);
// // //     const newAmounts = distribute(netTotal, weights);

// // //     // Apply new amounts
// // //     rows.forEach((r, idx) => {
// // //       r.amount_due = newAmounts[idx];
// // //       r.status = statusFor(r.amount_due, r.amount_paid);
// // //       r.updated_by = adminId;

// // //       // Store original/concession on installment 1 only
// // //       if (r.installment_number === 1) {
// // //         r.original_amount = baseAmount;
// // //         r.concession_id = concession._id;
// // //         r.concession_amount = concessionAmount;
// // //         r.concession_reason = concession.name;
// // //       }

// // //       updatedCount++;
// // //     });

// // //     await Promise.all(rows.map((r) => r.save()));
// // //   }

// // //   // Update student record
// // //   student.concession_id = concession._id;
// // //   student.concession_applied_at = new Date();
// // //   student.concession_applied_by = adminId;
// // //   await student.save();

// // //   await auditService.logAction({
// // //     userId: adminId,
// // //     action: 'APPLY_CONCESSION',
// // //     entity: 'Student',
// // //     entityId: studentId,
// // //     oldValues: null,
// // //     newValues: {
// // //       concession_id: concession._id,
// // //       concession_name: concession.name,
// // //       updated_rows: updatedCount,
// // //     },
// // //     ip,
// // //   });

// // //   return {
// // //     message: `Concession "${concession.name}" applied successfully.`,
// // //     concession: {
// // //       id: concession._id,
// // //       name: concession.name,
// // //       type: concession.type,
// // //       value: concession.value,
// // //     },
// // //     updated_installments: updatedCount,
// // //   };
// // // };

// // // // ----------------------------------------------------------------
// // // // Apply group concession to MANY students
// // // // ----------------------------------------------------------------
// // // exports.applyGroupConcession = async (
// // //   concessionId,
// // //   studentIds,
// // //   adminId,
// // //   ip = null
// // // ) => {
// // //   if (!mongoose.Types.ObjectId.isValid(concessionId)) {
// // //     throw createError(400, 'Invalid concession ID.');
// // //   }
// // //   if (!Array.isArray(studentIds) || studentIds.length === 0) {
// // //     throw createError(400, 'student_ids must be a non-empty array.');
// // //   }

// // //   const concession = await ConcessionMaster.findById(concessionId);
// // //   if (!concession || concession.status !== 'active') {
// // //     throw createError(404, 'Concession not found or inactive.');
// // //   }

// // //   const results = {
// // //     success: [],
// // //     failed: [],
// // //   };

// // //   for (const sid of studentIds) {
// // //     try {
// // //       const r = await exports.applyConcession(sid, concessionId, adminId, ip);
// // //       results.success.push({ student_id: sid, message: r.message });
// // //     } catch (err) {
// // //       results.failed.push({ student_id: sid, error: err.message });
// // //     }
// // //   }

// // //   return {
// // //     message: `Applied to ${results.success.length} student(s). Failed: ${results.failed.length}.`,
// // //     concession: {
// // //       id: concession._id,
// // //       name: concession.name,
// // //     },
// // //     results,
// // //   };
// // // };

// // // // ----------------------------------------------------------------
// // // // Remove concession
// // // // ----------------------------------------------------------------
// // // exports.removeConcession = async (studentId, adminId, ip = null) => {
// // //   if (!mongoose.Types.ObjectId.isValid(studentId)) {
// // //     throw createError(400, 'Invalid student ID.');
// // //   }

// // //   const student = await Student.findById(studentId);
// // //   if (!student) throw createError(404, 'Student not found.');

// // //   // Block if any payment is made
// // //   const paid = await StudentFee.findOne({ student_id: studentId, amount_paid: { $gt: 0 } });
// // //   if (paid) {
// // //     throw createError(400, 'Cannot remove concession after payment has been made.');
// // //   }

// // //   const fees = await StudentFee.find({
// // //     student_id: studentId,
// // //     status: { $in: ['pending', 'partial'] },
// // //   }).sort({ fee_component_id: 1, installment_number: 1 });

// // //   if (fees.length === 0) {
// // //     throw createError(400, 'No pending fees to remove concession from.');
// // //   }

// // //   // Group by component
// // //   const grouped = {};
// // //   fees.forEach((f) => {
// // //     const key = String(f.fee_component_id);
// // //     if (!grouped[key]) grouped[key] = [];
// // //     grouped[key].push(f);
// // //   });

// // //   for (const [compId, rows] of Object.entries(grouped)) {
// // //     const first = rows[0];

// // //     // Base = original_amount stored on installment 1 (or reconstruct if missing)
// // //     const baseAmount =
// // //       first.original_amount > 0
// // //         ? first.original_amount
// // //         : round2(first.amount_due * first.total_installments);

// // //     // Distribute base back across installments
// // //     const weights = rows.map((r) => r.amount_due);
// // //     const newAmounts = distribute(baseAmount, weights);

// // //     rows.forEach((r, idx) => {
// // //       r.amount_due = newAmounts[idx];
// // //       r.status = statusFor(r.amount_due, r.amount_paid);
// // //       r.updated_by = adminId;

// // //       if (r.installment_number === 1) {
// // //         r.original_amount = 0;
// // //         r.concession_id = null;
// // //         r.concession_amount = 0;
// // //         r.concession_reason = null;
// // //       }
// // //     });

// // //     await Promise.all(rows.map((r) => r.save()));
// // //   }

// // //   // Reset student
// // //   student.concession_id = null;
// // //   student.concession_applied_at = null;
// // //   student.concession_applied_by = null;
// // //   await student.save();

// // //   await auditService.logAction({
// // //     userId: adminId,
// // //     action: 'REMOVE_CONCESSION',
// // //     entity: 'Student',
// // //     entityId: studentId,
// // //     oldValues: null,
// // //     newValues: null,
// // //     ip,
// // //   });

// // //   return { message: 'Concession removed successfully.' };
// // // };


// // const mongoose = require('mongoose');
// // const Student = require('../../students/models/Student');
// // const StudentFee = require('../models/StudentFee');
// // const FeeComponent = require('../../courses/models/FeeComponent');
// // const ConcessionMaster = require('../models/ConcessionMaster');
// // const InstallmentSurcharge = require('../models/InstallmentSurcharge');
// // const auditService = require('../../audit/services/auditService');

// // const MAX_INSTALLMENTS = 12;

// // // ----------------------------------------------------------------
// // // Helpers
// // // ----------------------------------------------------------------
// // const createError = (statusCode, message) => {
// //   const err = new Error(message);
// //   err.statusCode = statusCode;
// //   return err;
// // };

// // const round2 = (n) => Math.round(n * 100) / 100;

// // const distribute = (total, weights) => {
// //   const n = weights.length;
// //   const totalP = Math.round(total * 100);
// //   if (n <= 1) return [totalP / 100];
// //   const sumW = weights.reduce((s, w) => s + Number(w || 0), 0);
// //   const equal = !(sumW > 0);
// //   const parts = [];
// //   let used = 0;
// //   for (let i = 0; i < n - 1; i++) {
// //     const share = equal ? 1 / n : Number(weights[i] || 0) / sumW;
// //     const p = Math.round(totalP * share);
// //     parts.push(p);
// //     used += p;
// //   }
// //   parts.push(totalP - used);
// //   return parts.map((p) => p / 100);
// // };

// // const computeConcessionAmount = (baseAmount, concession) => {
// //   if (!concession) return 0;
// //   return concession.type === 'percentage'
// //     ? round2((baseAmount * concession.value) / 100)
// //     : round2(Math.min(concession.value, baseAmount));
// // };

// // const isApplicable = (concession, feeComponentId) => {
// //   if (!concession) return false;
// //   if (concession.applicable_to === 'all_fees') return true;
// //   return (
// //     Array.isArray(concession.specific_fee_ids) &&
// //     concession.specific_fee_ids.some((id) => String(id) === String(feeComponentId))
// //   );
// // };

// // const statusFor = (due, paid) => {
// //   if (paid >= due) return 'paid';
// //   if (paid > 0) return 'partial';
// //   return 'pending';
// // };

// // const addMonthsUTC = (date, n) => {
// //   const d = new Date(date);
// //   d.setUTCMonth(d.getUTCMonth() + n);
// //   return d;
// // };

// // const todayUTC = () => {
// //   const t = new Date();
// //   return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
// // };

// // // ----------------------------------------------------------------
// // // Build the COURSE-LEVEL schedule (only splittable components)
// // // ----------------------------------------------------------------
// // const buildCourseSchedule = (options, grossTotal) => {
// //   if (Array.isArray(options.installments) && options.installments.length > 0) {
// //     const list = options.installments;
// //     if (list.length > MAX_INSTALLMENTS) {
// //       throw createError(400, `Maximum ${MAX_INSTALLMENTS} installments allowed.`);
// //     }
// //     const schedule = list.map((r, i) => {
// //       const due = new Date(r.due_date || r.date);
// //       const amount = round2(Number(r.amount));
// //       if (Number.isNaN(due.getTime())) {
// //         throw createError(400, `Installment ${i + 1}: due date is invalid.`);
// //       }
// //       if (!(amount > 0)) {
// //         throw createError(400, `Installment ${i + 1}: amount must be greater than 0.`);
// //       }
// //       return { due_date: due, amount };
// //     });

// //     for (let i = 1; i < schedule.length; i++) {
// //       if (schedule[i].due_date <= schedule[i - 1].due_date) {
// //         throw createError(400, `Installment ${i + 1}: due date must be after installment ${i}.`);
// //       }
// //     }

// //     const sum = round2(schedule.reduce((s, r) => s + r.amount, 0));
// //     if (Math.abs(sum - grossTotal) > 0.01) {
// //       throw createError(
// //         400,
// //         `Installment amounts (${sum}) must equal the splittable total (${grossTotal}).`
// //       );
// //     }
// //     return schedule;
// //   }

// //   const n = Math.max(1, Math.min(MAX_INSTALLMENTS, parseInt(options.number_of_installments, 10) || 1));
// //   const start = options.start_date ? new Date(options.start_date) : todayUTC();
// //   if (Number.isNaN(start.getTime())) {
// //     throw createError(400, 'start_date is invalid.');
// //   }

// //   const amounts = distribute(grossTotal, new Array(n).fill(1));
// //   const schedule = [];
// //   for (let i = 0; i < n; i++) {
// //     schedule.push({ due_date: addMonthsUTC(start, i), amount: amounts[i] });
// //   }
// //   return schedule;
// // };

// // // ----------------------------------------------------------------
// // // Split a course-level schedule across splittable components
// // // ----------------------------------------------------------------
// // const splitScheduleAcrossComponents = (schedule, componentNets) => {
// //   if (componentNets.length === 0) return [];

// //   const grandNet = round2(componentNets.reduce((s, c) => s + c.net, 0));
// //   if (grandNet <= 0) throw createError(400, 'Splittable total must be greater than zero.');

// //   if (componentNets.length === 1) {
// //     return [{ comp: componentNets[0].comp, net: componentNets[0].net, rows: schedule }];
// //   }

// //   const targets = componentNets.map((c) => round2(c.net));
// //   const drift = round2(grandNet - targets.reduce((a, b) => a + b, 0));
// //   targets[targets.length - 1] = round2(targets[targets.length - 1] + drift);

// //   return componentNets.map((c, ci) => {
// //     const target = targets[ci];
// //     const weight = target / grandNet;

// //     const rows = schedule.map((inst) => ({
// //       due_date: inst.due_date,
// //       amount: round2(inst.amount * weight),
// //     }));

// //     const colSum = round2(rows.reduce((s, r) => s + r.amount, 0));
// //     rows[rows.length - 1].amount = round2(
// //       rows[rows.length - 1].amount + (target - colSum)
// //     );

// //     return { comp: c.comp, net: target, rows };
// //   });
// // };

// // // ----------------------------------------------------------------
// // // Resolve components → rule + gate + net
// // // ----------------------------------------------------------------
// // async function resolveComponents(courseId, concession) {
// //   const components = await FeeComponent.find({ course_id: courseId, status: 'active' })
// //     .populate('fee_category_id');

// //   if (components.length === 0) {
// //     throw createError(400, 'No active fee components for this course.');
// //   }

// //   return components.map((comp) => {
// //     const gross = round2(Number(comp.one_time_amount));
// //     const concessionAmount = isApplicable(concession, comp._id)
// //       ? computeConcessionAmount(gross, concession)
// //       : 0;
// //     const net = round2(gross - concessionAmount);

// //     const rule =
// //       comp.payment_rule ||
// //       (comp.fee_category_id && comp.fee_category_id.default_payment_rule) ||
// //       'splittable';

// //     const isGate =
// //       comp.is_eligibility_gate !== null
// //         ? !!comp.is_eligibility_gate
// //         : !!(comp.fee_category_id && comp.fee_category_id.is_eligibility_gate);

// //     return { comp, gross, concessionAmount, net, rule, isGate };
// //   });
// // }

// // // ----------------------------------------------------------------
// // // Generate plan
// // // ----------------------------------------------------------------
// // exports.generateWithInstallments = async (
// //   studentId,
// //   courseId,
// //   options = {},
// //   adminId = null,
// //   ip = null
// // ) => {
// //   if (!mongoose.Types.ObjectId.isValid(studentId)) throw createError(400, 'Invalid student ID.');
// //   if (!mongoose.Types.ObjectId.isValid(courseId)) throw createError(400, 'Invalid course ID.');

// //   const student = await Student.findById(studentId);
// //   if (!student) throw createError(404, 'Student not found.');

// //   if (student.lifecycle_stage === 'admission' || student.lifecycle_stage === 'documents') {
// //     student.lifecycle_stage = 'fees';
// //     student.stage_status = 'in_progress';
// //     await student.save();
// //   }

// //   // Concession
// //   let concession = null;
// //   if (options.concession_id) {
// //     if (!mongoose.Types.ObjectId.isValid(options.concession_id)) throw createError(400, 'Invalid concession ID.');
// //     concession = await ConcessionMaster.findById(options.concession_id);
// //     if (!concession || concession.status !== 'active') throw createError(404, 'Concession not found or inactive.');
// //   }

// //   // Resolve components
// //   const resolved = await resolveComponents(courseId, concession);
// //   const splittable = resolved.filter((c) => c.rule === 'splittable');
// //   const singles = resolved.filter((c) => c.rule === 'single');

// //   const splittableNet = round2(splittable.reduce((s, c) => s + c.net, 0));

// //   // Installment count
// //   let count;
// //   if (Array.isArray(options.installments) && options.installments.length > 0) {
// //     count = options.installments.length;
// //   } else {
// //     count = Math.max(1, Math.min(MAX_INSTALLMENTS, parseInt(options.number_of_installments, 10) || 1));
// //   }

// //   // If no splittable components, only 1 installment allowed
// //   if (splittable.length === 0 && count !== 1) {
// //     throw createError(400, 'There are no splittable components; only 1 installment is allowed.');
// //   }

// //   // Surcharge
// //   const surcharge = count >= 2 ? await InstallmentSurcharge.amountFor(count) : 0;

// //   // Build course schedule against splittableNet only (surcharge is separate)
// //   let courseSchedule = [];
// //   if (splittable.length > 0) {
// //     courseSchedule = buildCourseSchedule(options, splittableNet);
// //   }

// //   // Split across splittable components
// //   const splittableBlocks = splitScheduleAcrossComponents(courseSchedule, splittable);

// //   // Sanity
// //   for (const block of splittableBlocks) {
// //     const colSum = round2(block.rows.reduce((s, r) => s + r.amount, 0));
// //     if (Math.abs(colSum - block.net) > 0.01) {
// //       throw createError(500, `Internal split mismatch for component ${block.comp.name}.`);
// //     }
// //   }

// //   // Build rows
// //   const allRows = [];

// //   // 1) Splittable rows
// //   for (const block of splittableBlocks) {
// //     const meta = splittable.find((c) => String(c.comp._id) === String(block.comp._id));
// //     block.rows.forEach((r, idx) => {
// //       allRows.push({
// //         student_id: studentId,
// //         course_id: courseId,
// //         fee_component_id: block.comp._id,
// //         fee_name: block.comp.name,
// //         is_surcharge: false,
// //         is_eligibility_gate: meta.isGate,
// //         original_amount: idx === 0 ? meta.gross : 0,
// //         concession_id: idx === 0 && concession ? concession._id : null,
// //         concession_amount: idx === 0 ? meta.concessionAmount : 0,
// //         concession_reason: idx === 0 && concession ? concession.name : null,
// //         amount_due: r.amount,
// //         amount_paid: 0,
// //         installment_number: idx + 1,
// //         total_installments: block.rows.length,
// //         due_date: r.due_date,
// //         required_for_exam: block.comp.required_for_exam,
// //         status: 'pending',
// //       });
// //     });
// //   }

// //   // 2) Single-installment components
// //   for (const c of singles) {
// //     allRows.push({
// //       student_id: studentId,
// //       course_id: courseId,
// //       fee_component_id: c.comp._id,
// //       fee_name: c.comp.name,
// //       is_surcharge: false,
// //       is_eligibility_gate: c.isGate,
// //       original_amount: c.gross,
// //       concession_id: concession ? concession._id : null,
// //       concession_amount: c.concessionAmount,
// //       concession_reason: concession ? concession.name : null,
// //       amount_due: c.net,
// //       amount_paid: 0,
// //       installment_number: 1,
// //       total_installments: 1,
// //       due_date: options.start_date ? new Date(options.start_date) : todayUTC(),
// //       required_for_exam: c.comp.required_for_exam,
// //       status: 'pending',
// //     });
// //   }

// //   // 3) Surcharge row
// //   if (surcharge > 0) {
// //     allRows.push({
// //       student_id: studentId,
// //       course_id: courseId,
// //       fee_component_id: null,
// //       fee_name: `Installment Surcharge (${count} installments)`,
// //       is_surcharge: true,
// //       is_eligibility_gate: false,
// //       original_amount: surcharge,
// //       concession_id: null,
// //       concession_amount: 0,
// //       concession_reason: null,
// //       amount_due: surcharge,
// //       amount_paid: 0,
// //       installment_number: 1,
// //       total_installments: 1,
// //       due_date: courseSchedule.length > 0
// //         ? courseSchedule[0].due_date
// //         : (options.start_date ? new Date(options.start_date) : todayUTC()),
// //       required_for_exam: false,
// //       status: 'pending',
// //     });
// //   }

// //   // Block regeneration if paid
// //   const paid = await StudentFee.findOne({
// //     student_id: studentId,
// //     course_id: courseId,
// //     amount_paid: { $gt: 0 },
// //   });
// //   if (paid) {
// //     throw createError(409, 'Cannot regenerate a payment plan after payments have been recorded.');
// //   }

// //   // Transaction
// //   const session = await mongoose.startSession();
// //   try {
// //     await session.withTransaction(async () => {
// //       await StudentFee.deleteMany(
// //         { student_id: studentId, course_id: courseId, amount_paid: 0 },
// //         { session }
// //       );
// //       await StudentFee.insertMany(allRows, { session });
// //     });
// //   } finally {
// //     session.endSession();
// //   }

// //   if (adminId) {
// //     await auditService.logAction({
// //       userId: adminId,
// //       action: 'GENERATE_FEE_LEDGER',
// //       entity: 'StudentFee',
// //       entityId: studentId,
// //       oldValues: null,
// //       newValues: {
// //         student_id: studentId,
// //         course_id: courseId,
// //         total_rows: allRows.length,
// //         splittable_net: splittableNet,
// //         surcharge,
// //         installment_count: count,
// //         concession_id: concession ? concession._id : null,
// //       },
// //       ip,
// //     });
// //   }

// //   return StudentFee.find({ student_id: studentId, course_id: courseId })
// //     .sort({ is_surcharge: 1, fee_component_id: 1, installment_number: 1 });
// // };

// // // ----------------------------------------------------------------
// // // Summary
// // // ----------------------------------------------------------------
// // exports.getInstallmentSummary = async (studentId) => {
// //   if (!mongoose.Types.ObjectId.isValid(studentId)) throw createError(400, 'Invalid student ID.');

// //   const fees = await StudentFee.find({ student_id: studentId })
// //     .populate('course_id', 'name')
// //     .populate('concession_id', 'name code')
// //     .sort({ is_surcharge: 1, fee_component_id: 1, installment_number: 1 });

// //   if (!fees || fees.length === 0) throw createError(404, 'No fee records found for this student.');

// //   const grouped = {};
// //   fees.forEach((fee) => {
// //     // Surcharge rows grouped under their own key
// //     const key = fee.is_surcharge ? '__surcharge__' : String(fee.fee_component_id);

// //     if (!grouped[key]) {
// //       grouped[key] = {
// //         fee_component_id: fee.fee_component_id || null,
// //         fee_name: fee.fee_name,
// //         course: fee.course_id ? fee.course_id.name : null,
// //         is_surcharge: !!fee.is_surcharge,
// //         is_eligibility_gate: !!fee.is_eligibility_gate,
// //         original_amount: 0,
// //         concession_amount: 0,
// //         concession_name: null,
// //         total_installments: fee.total_installments,
// //         installments: [],
// //       };
// //     }
// //     if (fee.installment_number === 1) {
// //       grouped[key].original_amount = fee.original_amount || 0;
// //       grouped[key].concession_amount = fee.concession_amount || 0;
// //       grouped[key].concession_name = fee.concession_id ? fee.concession_id.name : null;
// //     }
// //     grouped[key].installments.push({
// //       _id: fee._id,
// //       installment_number: fee.installment_number,
// //       amount_due: fee.amount_due,
// //       amount_paid: fee.amount_paid,
// //       balance: Math.max(0, round2(fee.amount_due - fee.amount_paid)),
// //       due_date: fee.due_date,
// //       status: fee.status,
// //       required_for_exam: fee.required_for_exam,
// //     });
// //   });

// //   let totalOriginal = 0, totalConcession = 0, totalDue = 0, totalPaid = 0;

// //   const componentSummaries = Object.values(grouped).map((c) => {
// //     const cDue = c.installments.reduce((s, i) => s + i.amount_due, 0);
// //     const cPaid = c.installments.reduce((s, i) => s + i.amount_paid, 0);
// //     const cBalance = Math.max(0, round2(cDue - cPaid));
// //     totalOriginal += c.original_amount;
// //     totalConcession += c.concession_amount;
// //     totalDue += cDue;
// //     totalPaid += cPaid;
// //     return {
// //       ...c,
// //       component_due: round2(cDue),
// //       component_paid: round2(cPaid),
// //       component_balance: cBalance,
// //     };
// //   });

// //   return {
// //     student_id: studentId,
// //     totals: {
// //       original: round2(totalOriginal),
// //       concession: round2(totalConcession),
// //       due: round2(totalDue),
// //       paid: round2(totalPaid),
// //       balance: Math.max(0, round2(totalDue - totalPaid)),
// //     },
// //     components: componentSummaries,
// //   };
// // };

// // // ----------------------------------------------------------------
// // // Apply concession (unchanged logic, uses original_amount)
// // // ----------------------------------------------------------------
// // exports.applyConcession = async (studentId, concessionId, adminId, ip = null) => {
// //   if (!mongoose.Types.ObjectId.isValid(studentId)) throw createError(400, 'Invalid student ID.');
// //   if (!mongoose.Types.ObjectId.isValid(concessionId)) throw createError(400, 'Invalid concession ID.');

// //   const student = await Student.findById(studentId);
// //   if (!student) throw createError(404, 'Student not found.');

// //   const concession = await ConcessionMaster.findById(concessionId);
// //   if (!concession || concession.status !== 'active') throw createError(404, 'Concession not found or inactive.');

// //   if (concession.concession_type === 'old_student' && student.admission_type !== 'old') {
// //     throw createError(400, 'Old Student concession can only be applied to re-enrolling students.');
// //   }

// //   const paid = await StudentFee.findOne({ student_id: studentId, amount_paid: { $gt: 0 } });
// //   if (paid) throw createError(400, 'Cannot apply concession after payment has been made.');

// //   const fees = await StudentFee.find({
// //     student_id: studentId,
// //     status: { $in: ['pending', 'partial'] },
// //     is_surcharge: { $ne: true },
// //   }).sort({ fee_component_id: 1, installment_number: 1 });

// //   if (fees.length === 0) throw createError(400, 'No pending fees to apply concession to.');

// //   const grouped = {};
// //   fees.forEach((f) => {
// //     const key = String(f.fee_component_id);
// //     if (!grouped[key]) grouped[key] = [];
// //     grouped[key].push(f);
// //   });

// //   let updatedCount = 0;

// //   for (const [compId, rows] of Object.entries(grouped)) {
// //     if (!isApplicable(concession, compId)) continue;

// //     const first = rows[0];
// //     const baseAmount =
// //       first.original_amount > 0
// //         ? round2(first.original_amount)
// //         : round2(rows.reduce((s, r) => s + r.amount_due, 0));

// //     const concessionAmount = computeConcessionAmount(baseAmount, concession);
// //     const netTotal = round2(baseAmount - concessionAmount);

// //     const weights = rows.map((r) => r.amount_due);
// //     const newAmounts = distribute(netTotal, weights);

// //     rows.forEach((r, idx) => {
// //       r.amount_due = newAmounts[idx];
// //       r.status = statusFor(r.amount_due, r.amount_paid);
// //       r.updated_by = adminId;
// //       if (r.installment_number === 1) {
// //         r.original_amount = baseAmount;
// //         r.concession_id = concession._id;
// //         r.concession_amount = concessionAmount;
// //         r.concession_reason = concession.name;
// //       }
// //       updatedCount++;
// //     });

// //     await Promise.all(rows.map((r) => r.save()));
// //   }

// //   student.concession_id = concession._id;
// //   student.concession_applied_at = new Date();
// //   student.concession_applied_by = adminId;
// //   await student.save();

// //   await auditService.logAction({
// //     userId: adminId,
// //     action: 'APPLY_CONCESSION',
// //     entity: 'Student',
// //     entityId: studentId,
// //     oldValues: null,
// //     newValues: { concession_id: concession._id, concession_name: concession.name, updated_rows: updatedCount },
// //     ip,
// //   });

// //   return {
// //     message: `Concession "${concession.name}" applied successfully.`,
// //     concession: { id: concession._id, name: concession.name, type: concession.type, value: concession.value },
// //     updated_installments: updatedCount,
// //   };
// // };

// // // ----------------------------------------------------------------
// // // Group concession
// // // ----------------------------------------------------------------
// // exports.applyGroupConcession = async (concessionId, studentIds, adminId, ip = null) => {
// //   if (!mongoose.Types.ObjectId.isValid(concessionId)) throw createError(400, 'Invalid concession ID.');
// //   if (!Array.isArray(studentIds) || studentIds.length === 0) {
// //     throw createError(400, 'student_ids must be a non-empty array.');
// //   }

// //   const concession = await ConcessionMaster.findById(concessionId);
// //   if (!concession || concession.status !== 'active') throw createError(404, 'Concession not found or inactive.');

// //   const results = { success: [], failed: [] };
// //   for (const sid of studentIds) {
// //     try {
// //       const r = await exports.applyConcession(sid, concessionId, adminId, ip);
// //       results.success.push({ student_id: sid, message: r.message });
// //     } catch (err) {
// //       results.failed.push({ student_id: sid, error: err.message });
// //     }
// //   }

// //   return {
// //     message: `Applied to ${results.success.length} student(s). Failed: ${results.failed.length}.`,
// //     concession: { id: concession._id, name: concession.name },
// //     results,
// //   };
// // };

// // // ----------------------------------------------------------------
// // // Remove concession
// // // ----------------------------------------------------------------
// // exports.removeConcession = async (studentId, adminId, ip = null) => {
// //   if (!mongoose.Types.ObjectId.isValid(studentId)) throw createError(400, 'Invalid student ID.');

// //   const student = await Student.findById(studentId);
// //   if (!student) throw createError(404, 'Student not found.');

// //   const paid = await StudentFee.findOne({ student_id: studentId, amount_paid: { $gt: 0 } });
// //   if (paid) throw createError(400, 'Cannot remove concession after payment has been made.');

// //   const fees = await StudentFee.find({
// //     student_id: studentId,
// //     status: { $in: ['pending', 'partial'] },
// //     is_surcharge: { $ne: true },
// //   }).sort({ fee_component_id: 1, installment_number: 1 });

// //   if (fees.length === 0) throw createError(400, 'No pending fees to remove concession from.');

// //   const grouped = {};
// //   fees.forEach((f) => {
// //     const key = String(f.fee_component_id);
// //     if (!grouped[key]) grouped[key] = [];
// //     grouped[key].push(f);
// //   });

// //   for (const rows of Object.values(grouped)) {
// //     const first = rows[0];
// //     const baseAmount =
// //       first.original_amount > 0
// //         ? round2(first.original_amount)
// //         : round2(rows.reduce((s, r) => s + r.amount_due, 0) + (first.concession_amount || 0));

// //     const weights = rows.map((r) => r.amount_due);
// //     const newAmounts = distribute(baseAmount, weights);

// //     rows.forEach((r, idx) => {
// //       r.amount_due = newAmounts[idx];
// //       r.status = statusFor(r.amount_due, r.amount_paid);
// //       r.updated_by = adminId;
// //       if (r.installment_number === 1) {
// //         r.original_amount = 0;
// //         r.concession_id = null;
// //         r.concession_amount = 0;
// //         r.concession_reason = null;
// //       }
// //     });

// //     await Promise.all(rows.map((r) => r.save()));
// //   }

// //   student.concession_id = null;
// //   student.concession_applied_at = null;
// //   student.concession_applied_by = null;
// //   await student.save();

// //   await auditService.logAction({
// //     userId: adminId,
// //     action: 'REMOVE_CONCESSION',
// //     entity: 'Student',
// //     entityId: studentId,
// //     oldValues: null,
// //     newValues: null,
// //     ip,
// //   });

// //   return { message: 'Concession removed successfully.' };
// // };




// const mongoose = require('mongoose');
// const Student = require('../../students/models/Student');
// const StudentFee = require('../models/StudentFee');
// const FeeComponent = require('../../courses/models/FeeComponent');
// const ConcessionMaster = require('../models/ConcessionMaster');
// const InstallmentSurcharge = require('../models/InstallmentSurcharge');
// const auditService = require('../../audit/services/auditService');

// const MAX_INSTALLMENTS = 4;

// // ----------------------------------------------------------------
// // Helpers
// // ----------------------------------------------------------------
// const createError = (statusCode, message) => {
//   const err = new Error(message);
//   err.statusCode = statusCode;
//   return err;
// };

// const round2 = (n) => Math.round(n * 100) / 100;

// const distribute = (total, weights) => {
//   const n = weights.length;
//   const totalP = Math.round(total * 100);
//   if (n <= 1) return [totalP / 100];

//   const sumW = weights.reduce((s, w) => s + Number(w || 0), 0);
//   const equal = !(sumW > 0);
//   const parts = [];
//   let used = 0;

//   for (let i = 0; i < n - 1; i++) {
//     const share = equal ? 1 / n : Number(weights[i] || 0) / sumW;
//     const p = Math.round(totalP * share);
//     parts.push(p);
//     used += p;
//   }

//   parts.push(totalP - used);
//   return parts.map((p) => p / 100);
// };

// const computeConcessionAmount = (baseAmount, concession) => {
//   if (!concession) return 0;

//   return concession.type === 'percentage'
//     ? round2((baseAmount * concession.value) / 100)
//     : round2(Math.min(concession.value, baseAmount));
// };

// const isApplicable = (concession, feeComponentId) => {
//   if (!concession) return false;
//   if (concession.applicable_to === 'all_fees') return true;

//   return (
//     Array.isArray(concession.specific_fee_ids) &&
//     concession.specific_fee_ids.some(
//       (id) => String(id) === String(feeComponentId)
//     )
//   );
// };

// const statusFor = (due, paid) => {
//   if (paid >= due) return 'paid';
//   if (paid > 0) return 'partial';
//   return 'pending';
// };

// const addMonthsUTC = (date, n) => {
//   const d = new Date(date);
//   d.setUTCMonth(d.getUTCMonth() + n);
//   return d;
// };

// const todayUTC = () => {
//   const t = new Date();
//   return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
// };

// // ----------------------------------------------------------------
// // Build the COURSE-LEVEL schedule (only splittable components)
// // ----------------------------------------------------------------
// const buildCourseSchedule = (options, grossTotal) => {
//   if (Array.isArray(options.installments) && options.installments.length > 0) {
//     const list = options.installments;

//     if (list.length > MAX_INSTALLMENTS) {
//       throw createError(400, `Maximum ${MAX_INSTALLMENTS} installments allowed.`);
//     }

//     const schedule = list.map((r, i) => {
//       const due = new Date(r.due_date || r.date);
//       const amount = round2(Number(r.amount));

//       if (Number.isNaN(due.getTime())) {
//         throw createError(400, `Installment ${i + 1}: due date is invalid.`);
//       }

//       if (!(amount > 0)) {
//         throw createError(400, `Installment ${i + 1}: amount must be greater than 0.`);
//       }

//       return { due_date: due, amount };
//     });

//     for (let i = 1; i < schedule.length; i++) {
//       if (schedule[i].due_date <= schedule[i - 1].due_date) {
//         throw createError(
//           400,
//           `Installment ${i + 1}: due date must be after installment ${i}.`
//         );
//       }
//     }

//     const sum = round2(schedule.reduce((s, r) => s + r.amount, 0));

//     if (Math.abs(sum - grossTotal) > 0.01) {
//       throw createError(
//         400,
//         `Installment amounts (${sum}) must equal the splittable total (${grossTotal}).`
//       );
//     }

//     return schedule;
//   }

//   const n = Math.max(
//     1,
//     Math.min(
//       MAX_INSTALLMENTS,
//       parseInt(options.number_of_installments, 10) || 1
//     )
//   );

//   const start = options.start_date
//     ? new Date(options.start_date)
//     : todayUTC();

//   if (Number.isNaN(start.getTime())) {
//     throw createError(400, 'start_date is invalid.');
//   }

//   const amounts = distribute(grossTotal, new Array(n).fill(1));
//   const schedule = [];

//   for (let i = 0; i < n; i++) {
//     schedule.push({
//       due_date: addMonthsUTC(start, i),
//       amount: amounts[i],
//     });
//   }

//   return schedule;
// };

// // ----------------------------------------------------------------
// // Split a course-level schedule across splittable components
// // ----------------------------------------------------------------
// const splitScheduleAcrossComponents = (schedule, componentNets) => {
//   if (componentNets.length === 0) return [];

//   const grandNet = round2(
//     componentNets.reduce((s, c) => s + c.net, 0)
//   );

//   if (grandNet <= 0) {
//     throw createError(400, 'Splittable total must be greater than zero.');
//   }

//   if (componentNets.length === 1) {
//     return [{
//       comp: componentNets[0].comp,
//       net: componentNets[0].net,
//       rows: schedule,
//     }];
//   }

//   const targets = componentNets.map((c) => round2(c.net));
//   const drift = round2(
//     grandNet - targets.reduce((a, b) => a + b, 0)
//   );

//   targets[targets.length - 1] = round2(
//     targets[targets.length - 1] + drift
//   );

//   return componentNets.map((c, ci) => {
//     const target = targets[ci];
//     const weight = target / grandNet;

//     const rows = schedule.map((inst) => ({
//       due_date: inst.due_date,
//       amount: round2(inst.amount * weight),
//     }));

//     const colSum = round2(
//       rows.reduce((s, r) => s + r.amount, 0)
//     );

//     rows[rows.length - 1].amount = round2(
//       rows[rows.length - 1].amount + (target - colSum)
//     );

//     return {
//       comp: c.comp,
//       net: target,
//       rows,
//     };
//   });
// };

// // ----------------------------------------------------------------
// // Resolve components → rule + gate + net
// // ----------------------------------------------------------------
// async function resolveComponents(courseId, concession) {
//   const components = await FeeComponent.find({
//     course_id: courseId,
//     status: 'active',
//   }).populate('fee_category_id');

//   if (components.length === 0) {
//     throw createError(400, 'No active fee components for this course.');
//   }

//   return components.map((comp) => {
//     const gross = round2(Number(comp.one_time_amount));

//     const concessionAmount = isApplicable(concession, comp._id)
//       ? computeConcessionAmount(gross, concession)
//       : 0;

//     const net = round2(gross - concessionAmount);

//     const rule =
//       comp.payment_rule ||
//       (comp.fee_category_id &&
//         comp.fee_category_id.default_payment_rule) ||
//       'splittable';

//     const isGate =
//       comp.is_eligibility_gate !== null
//         ? !!comp.is_eligibility_gate
//         : !!(
//             comp.fee_category_id &&
//             comp.fee_category_id.is_eligibility_gate
//           );

//     return {
//       comp,
//       gross,
//       concessionAmount,
//       net,
//       rule,
//       isGate,
//     };
//   });
// }

// // ----------------------------------------------------------------
// // Generate plan
// // ----------------------------------------------------------------
// exports.generateWithInstallments = async (
//   studentId,
//   courseId,
//   options = {},
//   adminId = null,
//   ip = null
// ) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw createError(400, 'Invalid student ID.');
//   }

//   if (!mongoose.Types.ObjectId.isValid(courseId)) {
//     throw createError(400, 'Invalid course ID.');
//   }

//   const student = await Student.findById(studentId);

//   if (!student) {
//     throw createError(404, 'Student not found.');
//   }

//   if (
//     student.lifecycle_stage === 'admission' ||
//     student.lifecycle_stage === 'documents'
//   ) {
//     student.lifecycle_stage = 'fees';
//     student.stage_status = 'in_progress';
//     await student.save();
//   }

//   // Concession
//   let concession = null;

//   if (options.concession_id) {
//     if (!mongoose.Types.ObjectId.isValid(options.concession_id)) {
//       throw createError(400, 'Invalid concession ID.');
//     }

//     concession = await ConcessionMaster.findById(options.concession_id);

//     if (!concession || concession.status !== 'active') {
//       throw createError(404, 'Concession not found or inactive.');
//     }
//   }

//   // Resolve components
//   const resolved = await resolveComponents(courseId, concession);

//   const splittable = resolved.filter((c) => c.rule === 'splittable');
//   const singles = resolved.filter((c) => c.rule === 'single');

//   const splittableNet = round2(
//     splittable.reduce((s, c) => s + c.net, 0)
//   );

//   // Installment count
//   let count;

//   if (
//     Array.isArray(options.installments) &&
//     options.installments.length > 0
//   ) {
//     count = options.installments.length;
//   } else {
//     count = Math.max(
//       1,
//       Math.min(
//         MAX_INSTALLMENTS,
//         parseInt(options.number_of_installments, 10) || 1
//       )
//     );
//   }

//   // If no splittable components, only 1 installment allowed
//   if (splittable.length === 0 && count !== 1) {
//     throw createError(
//       400,
//       'There are no splittable components; only 1 installment is allowed.'
//     );
//   }

//   // Surcharge
//   const surcharge =
//     count >= 2
//       ? await InstallmentSurcharge.amountFor(count)
//       : 0;

//   // Build course schedule against splittableNet only
//   // (surcharge is separate)
//   let courseSchedule = [];

//   if (splittable.length > 0) {
//     courseSchedule = buildCourseSchedule(options, splittableNet);
//   }
//     // Split across splittable components
//   const splittableBlocks = splitScheduleAcrossComponents(
//     courseSchedule,
//     splittable
//   );

//   // Sanity
//   for (const block of splittableBlocks) {
//     const colSum = round2(
//       block.rows.reduce((s, r) => s + r.amount, 0)
//     );

//     if (Math.abs(colSum - block.net) > 0.01) {
//       throw createError(
//         500,
//         `Internal split mismatch for component ${block.comp.name}.`
//       );
//     }
//   }

//   // Build rows
//   const allRows = [];

//   // 1) Splittable rows
//   for (const block of splittableBlocks) {
//     const meta = splittable.find(
//       (c) => String(c.comp._id) === String(block.comp._id)
//     );

//     block.rows.forEach((r, idx) => {
//       allRows.push({
//         student_id: studentId,
//         course_id: courseId,
//         fee_component_id: block.comp._id,
//         fee_name: block.comp.name,
//         is_surcharge: false,
//         is_eligibility_gate: meta.isGate,
//         original_amount: idx === 0 ? meta.gross : 0,
//         concession_id:
//           idx === 0 && concession ? concession._id : null,
//         concession_amount:
//           idx === 0 ? meta.concessionAmount : 0,
//         concession_reason:
//           idx === 0 && concession ? concession.name : null,
//         amount_due: r.amount,
//         amount_paid: 0,
//         installment_number: idx + 1,
//         total_installments: block.rows.length,
//         due_date: r.due_date,
//         required_for_exam: block.comp.required_for_exam,
//         status: 'pending',
//       });
//     });
//   }

//   // 2) Single-installment components
//   for (const c of singles) {
//     allRows.push({
//       student_id: studentId,
//       course_id: courseId,
//       fee_component_id: c.comp._id,
//       fee_name: c.comp.name,
//       is_surcharge: false,
//       is_eligibility_gate: c.isGate,
//       original_amount: c.gross,
//       concession_id: concession ? concession._id : null,
//       concession_amount: c.concessionAmount,
//       concession_reason: concession ? concession.name : null,
//       amount_due: c.net,
//       amount_paid: 0,
//       installment_number: 1,
//       total_installments: 1,
//       due_date: options.start_date
//         ? new Date(options.start_date)
//         : todayUTC(),
//       required_for_exam: c.comp.required_for_exam,
//       status: 'pending',
//     });
//   }

//   // 3) Surcharge row
//   if (surcharge > 0) {
//     allRows.push({
//       student_id: studentId,
//       course_id: courseId,
//       fee_component_id: null,
//       fee_name: `Installment Surcharge (${count} installments)`,
//       is_surcharge: true,
//       is_eligibility_gate: false,
//       original_amount: surcharge,
//       concession_id: null,
//       concession_amount: 0,
//       concession_reason: null,
//       amount_due: surcharge,
//       amount_paid: 0,
//       installment_number: 1,
//       total_installments: 1,
//       due_date:
//         courseSchedule.length > 0
//           ? courseSchedule[0].due_date
//           : options.start_date
//             ? new Date(options.start_date)
//             : todayUTC(),
//       required_for_exam: false,
//       status: 'pending',
//     });
//   }

//   // Block regeneration if paid
//   const paid = await StudentFee.findOne({
//     student_id: studentId,
//     course_id: courseId,
//     amount_paid: { $gt: 0 },
//   });

//   if (paid) {
//     throw createError(
//       409,
//       'Cannot regenerate a payment plan after payments have been recorded.'
//     );
//   }

//   // Transaction
//   const session = await mongoose.startSession();

//   try {
//     await session.withTransaction(async () => {
//       await StudentFee.deleteMany(
//         {
//           student_id: studentId,
//           course_id: courseId,
//           amount_paid: 0,
//         },
//         { session }
//       );

//       await StudentFee.insertMany(allRows, { session });
//     });
//   } finally {
//     session.endSession();
//   }

//   if (adminId) {
//     await auditService.logAction({
//       userId: adminId,
//       action: 'GENERATE_FEE_LEDGER',
//       entity: 'StudentFee',
//       entityId: studentId,
//       oldValues: null,
//       newValues: {
//         student_id: studentId,
//         course_id: courseId,
//         total_rows: allRows.length,
//         splittable_net: splittableNet,
//         surcharge,
//         installment_count: count,
//         concession_id: concession ? concession._id : null,
//       },
//       ip,
//     });
//   }

//   return StudentFee.find({
//     student_id: studentId,
//     course_id: courseId,
//   }).sort({
//     is_surcharge: 1,
//     fee_component_id: 1,
//     installment_number: 1,
//   });
// };

// // ----------------------------------------------------------------
// // Summary
// // ----------------------------------------------------------------
// exports.getInstallmentSummary = async (studentId) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw createError(400, 'Invalid student ID.');
//   }

//   const fees = await StudentFee.find({
//     student_id: studentId,
//   })
//     .populate('course_id', 'name')
//     .populate('concession_id', 'name code')
//     .sort({
//       is_surcharge: 1,
//       fee_component_id: 1,
//       installment_number: 1,
//     });

//   if (!fees || fees.length === 0) {
//     throw createError(404, 'No fee records found for this student.');
//   }

//   const grouped = {};

//   fees.forEach((fee) => {
//     // Surcharge rows grouped under their own key
//     const key = fee.is_surcharge
//       ? '__surcharge__'
//       : String(fee.fee_component_id);

//     if (!grouped[key]) {
//       grouped[key] = {
//         fee_component_id: fee.fee_component_id || null,
//         fee_name: fee.fee_name,
//         course: fee.course_id ? fee.course_id.name : null,
//         is_surcharge: !!fee.is_surcharge,
//         is_eligibility_gate: !!fee.is_eligibility_gate,
//         original_amount: 0,
//         concession_amount: 0,
//         concession_name: null,
//         total_installments: fee.total_installments,
//         installments: [],
//       };
//     }

//     if (fee.installment_number === 1) {
//       grouped[key].original_amount = fee.original_amount || 0;
//       grouped[key].concession_amount = fee.concession_amount || 0;
//       grouped[key].concession_name =
//         fee.concession_id ? fee.concession_id.name : null;
//     }

//     grouped[key].installments.push({
//       _id: fee._id,
//       installment_number: fee.installment_number,
//       amount_due: fee.amount_due,
//       amount_paid: fee.amount_paid,
//       balance: Math.max(
//         0,
//         round2(fee.amount_due - fee.amount_paid)
//       ),
//       due_date: fee.due_date,
//       status: fee.status,
//       required_for_exam: fee.required_for_exam,
//     });
//   });

//   let totalOriginal = 0;
//   let totalConcession = 0;
//   let totalDue = 0;
//   let totalPaid = 0;

//   const componentSummaries = Object.values(grouped).map((c) => {
//     const cDue = c.installments.reduce(
//       (s, i) => s + Number(i.amount_due || 0),
//       0
//     );

//     const cPaid = c.installments.reduce(
//       (s, i) => s + Number(i.amount_paid || 0),
//       0
//     );

//     const cBalance = Math.max(0, round2(cDue - cPaid));

//     totalOriginal += Number(c.original_amount || 0);
//     totalConcession += Number(c.concession_amount || 0);
//     totalDue += cDue;
//     totalPaid += cPaid;

//     return {
//       ...c,
//       component_due: round2(cDue),
//       component_paid: round2(cPaid),
//       component_balance: cBalance,
//     };
//   });

//   // Plan count is stored on every StudentFee row.
//   const installmentCount = fees.reduce(
//     (max, fee) =>
//       Math.max(max, Number(fee.total_installments || 1)),
//     1
//   );

//   const paymentPlan =
//     installmentCount > 1 ? 'installments' : 'one_time';

//   // Aggregate all fee-component rows belonging to the same installment.
//   const installmentGroups = new Map();

//   fees.forEach((fee) => {
//     const no = Number(fee.installment_number || 1);
//     const due = round2(Number(fee.amount_due || 0));
//     const paid = round2(Number(fee.amount_paid || 0));
//     const balance = Math.max(0, round2(due - paid));

//     if (!installmentGroups.has(no)) {
//       installmentGroups.set(no, {
//         installment_no: no,
//         installment_number: no,
//         amount_due: 0,
//         amount_paid: 0,
//         balance: 0,
//         due_date: fee.due_date || null,
//         status: 'pending',
//         items: [],
//       });
//     }

//     const item = installmentGroups.get(no);

//     item.amount_due = round2(item.amount_due + due);
//     item.amount_paid = round2(item.amount_paid + paid);
//     item.balance = round2(item.balance + balance);

//     if (
//       fee.due_date &&
//       (!item.due_date ||
//         new Date(fee.due_date) < new Date(item.due_date))
//     ) {
//       item.due_date = fee.due_date;
//     }

//     item.items.push({
//       id: fee._id,
//       fee_component_id: fee.fee_component_id || null,
//       fee_name: fee.fee_name,
//       is_surcharge: !!fee.is_surcharge,
//       amount_due: due,
//       amount_paid: paid,
//       balance,
//       due_date: fee.due_date || null,
//       status: fee.status,
//     });
//   });
//     const installments = Array.from(installmentGroups.values())
//     .map((item) => ({
//       ...item,
//       amount_due: round2(item.amount_due),
//       amount_paid: round2(item.amount_paid),
//       balance: round2(item.balance),
//       status:
//         item.balance <= 0
//           ? 'paid'
//           : item.amount_paid > 0
//             ? 'partial'
//             : 'pending',
//     }))
//     .sort((a, b) => a.installment_no - b.installment_no);

//   const next =
//     installments.find((item) => item.balance > 0) || null;

//   const totalBalance = Math.max(
//     0,
//     round2(totalDue - totalPaid)
//   );

//   return {
//     student_id: studentId,

//     paymentPlan,
//     payment_plan: paymentPlan,
//     plan_type: paymentPlan,
//     installment_count: installmentCount,

//     totals: {
//       original: round2(totalOriginal),
//       concession: round2(totalConcession),
//       due: round2(totalDue),
//       paid: round2(totalPaid),
//       balance: totalBalance,
//     },

//     // Top-level fields for Collect Payment frontend
//     totalDue: round2(totalDue),
//     totalPaid: round2(totalPaid),
//     balance: totalBalance,

//     installments,
//     next,

//     components: componentSummaries,

//     // Flat ledger for existing consumers
//     ledger: fees.map((fee) => ({
//       _id: fee._id,
//       student_id: fee.student_id,
//       course_id: fee.course_id,
//       fee_component_id: fee.fee_component_id || null,
//       fee_name: fee.fee_name,
//       is_surcharge: !!fee.is_surcharge,
//       installment_number: fee.installment_number,
//       total_installments: fee.total_installments,
//       amount_due: Number(fee.amount_due || 0),
//       amount_paid: Number(fee.amount_paid || 0),
//       balance: Math.max(
//         0,
//         round2(
//           Number(fee.amount_due || 0) -
//           Number(fee.amount_paid || 0)
//         )
//       ),
//       due_date: fee.due_date || null,
//       status: fee.status,
//       required_for_exam: fee.required_for_exam,
//     })),
//   };
// };

// // ----------------------------------------------------------------
// // Apply concession (unchanged logic, uses original_amount)
// // ----------------------------------------------------------------
// exports.applyConcession = async (
//   studentId,
//   concessionId,
//   adminId,
//   ip = null
// ) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw createError(400, 'Invalid student ID.');
//   }

//   if (!mongoose.Types.ObjectId.isValid(concessionId)) {
//     throw createError(400, 'Invalid concession ID.');
//   }

//   const student = await Student.findById(studentId);

//   if (!student) {
//     throw createError(404, 'Student not found.');
//   }

//   const concession = await ConcessionMaster.findById(concessionId);

//   if (!concession || concession.status !== 'active') {
//     throw createError(404, 'Concession not found or inactive.');
//   }

//   // if (
//   //   concession.concession_type === 'old_student' &&
//   //   student.admission_type !== 'old'
//   // ) {
//   //   throw createError(
//   //     400,
//   //     'Old Student concession can only be applied to re-enrolling students.'
//   //   );
//   // }

//   const paid = await StudentFee.findOne({
//     student_id: studentId,
//     amount_paid: { $gt: 0 },
//   });

//   if (paid) {
//     throw createError(
//       400,
//       'Cannot apply concession after payment has been made.'
//     );
//   }

//   const fees = await StudentFee.find({
//     student_id: studentId,
//     status: { $in: ['pending', 'partial'] },
//     is_surcharge: { $ne: true },
//   }).sort({
//     fee_component_id: 1,
//     installment_number: 1,
//   });

//   if (fees.length === 0) {
//     throw createError(
//       400,
//       'No pending fees to apply concession to.'
//     );
//   }

//   const grouped = {};

//   fees.forEach((f) => {
//     const key = String(f.fee_component_id);

//     if (!grouped[key]) {
//       grouped[key] = [];
//     }

//     grouped[key].push(f);
//   });

//   let updatedCount = 0;

//   for (const [compId, rows] of Object.entries(grouped)) {
//     if (!isApplicable(concession, compId)) continue;

//     const first = rows[0];

//     const baseAmount =
//       first.original_amount > 0
//         ? round2(first.original_amount)
//         : round2(
//             rows.reduce((s, r) => s + r.amount_due, 0)
//           );

//     const concessionAmount = computeConcessionAmount(
//       baseAmount,
//       concession
//     );

//     const netTotal = round2(
//       baseAmount - concessionAmount
//     );

//     const weights = rows.map((r) => r.amount_due);
//     const newAmounts = distribute(netTotal, weights);

//     rows.forEach((r, idx) => {
//       r.amount_due = newAmounts[idx];
//       r.status = statusFor(r.amount_due, r.amount_paid);
//       r.updated_by = adminId;

//       if (r.installment_number === 1) {
//         r.original_amount = baseAmount;
//         r.concession_id = concession._id;
//         r.concession_amount = concessionAmount;
//         r.concession_reason = concession.name;
//       }

//       updatedCount++;
//     });

//     await Promise.all(rows.map((r) => r.save()));
//   }

//   student.concession_id = concession._id;
//   student.concession_applied_at = new Date();
//   student.concession_applied_by = adminId;

//   await student.save();

//   await auditService.logAction({
//     userId: adminId,
//     action: 'APPLY_CONCESSION',
//     entity: 'Student',
//     entityId: studentId,
//     oldValues: null,
//     newValues: {
//       concession_id: concession._id,
//       concession_name: concession.name,
//       updated_rows: updatedCount,
//     },
//     ip,
//   });

//   return {
//     message: `Concession "${concession.name}" applied successfully.`,
//     concession: {
//       id: concession._id,
//       name: concession.name,
//       type: concession.type,
//       value: concession.value,
//     },
//     updated_installments: updatedCount,
//   };
// };

// // ----------------------------------------------------------------
// // Group concession
// // ----------------------------------------------------------------
// exports.applyGroupConcession = async (
//   concessionId,
//   studentIds,
//   adminId,
//   ip = null
// ) => {
//   if (!mongoose.Types.ObjectId.isValid(concessionId)) {
//     throw createError(400, 'Invalid concession ID.');
//   }

//   if (!Array.isArray(studentIds) || studentIds.length === 0) {
//     throw createError(
//       400,
//       'student_ids must be a non-empty array.'
//     );
//   }

//   const concession = await ConcessionMaster.findById(concessionId);

//   if (!concession || concession.status !== 'active') {
//     throw createError(404, 'Concession not found or inactive.');
//   }

//   const results = {
//     success: [],
//     failed: [],
//   };

//   for (const sid of studentIds) {
//     try {
//       const r = await exports.applyConcession(
//         sid,
//         concessionId,
//         adminId,
//         ip
//       );

//       results.success.push({
//         student_id: sid,
//         message: r.message,
//       });
//     } catch (err) {
//       results.failed.push({
//         student_id: sid,
//         error: err.message,
//       });
//     }
//   }

//   return {
//     message: `Applied to ${results.success.length} student(s). Failed: ${results.failed.length}.`,
//     concession: {
//       id: concession._id,
//       name: concession.name,
//     },
//     results,
//   };
// };

// // ----------------------------------------------------------------
// // Remove concession
// // ----------------------------------------------------------------
// exports.removeConcession = async (
//   studentId,
//   adminId,
//   ip = null
// ) => {
//   if (!mongoose.Types.ObjectId.isValid(studentId)) {
//     throw createError(400, 'Invalid student ID.');
//   }

//   const student = await Student.findById(studentId);

//   if (!student) {
//     throw createError(404, 'Student not found.');
//   }

//   const paid = await StudentFee.findOne({
//     student_id: studentId,
//     amount_paid: { $gt: 0 },
//   });

//   if (paid) {
//     throw createError(
//       400,
//       'Cannot remove concession after payment has been made.'
//     );
//   }

//   const fees = await StudentFee.find({
//     student_id: studentId,
//     status: { $in: ['pending', 'partial'] },
//     is_surcharge: { $ne: true },
//   }).sort({
//     fee_component_id: 1,
//     installment_number: 1,
//   });

//   if (fees.length === 0) {
//     throw createError(
//       400,
//       'No pending fees to remove concession from.'
//     );
//   }

//   const grouped = {};

//   fees.forEach((f) => {
//     const key = String(f.fee_component_id);

//     if (!grouped[key]) {
//       grouped[key] = [];
//     }

//     grouped[key].push(f);
//   });

//   for (const rows of Object.values(grouped)) {
//     const first = rows[0];

//     const baseAmount =
//       first.original_amount > 0
//         ? round2(first.original_amount)
//         : round2(
//             rows.reduce((s, r) => s + r.amount_due, 0) +
//             (first.concession_amount || 0)
//           );

//     const weights = rows.map((r) => r.amount_due);
//     const newAmounts = distribute(baseAmount, weights);

//     rows.forEach((r, idx) => {
//       r.amount_due = newAmounts[idx];
//       r.status = statusFor(r.amount_due, r.amount_paid);
//       r.updated_by = adminId;

//       if (r.installment_number === 1) {
//         r.original_amount = 0;
//         r.concession_id = null;
//         r.concession_amount = 0;
//         r.concession_reason = null;
//       }
//     });

//     await Promise.all(rows.map((r) => r.save()));
//   }

//   student.concession_id = null;
//   student.concession_applied_at = null;
//   student.concession_applied_by = null;

//   await student.save();

//   await auditService.logAction({
//     userId: adminId,
//     action: 'REMOVE_CONCESSION',
//     entity: 'Student',
//     entityId: studentId,
//     oldValues: null,
//     newValues: null,
//     ip,
//   });

//   return {
//     message: 'Concession removed successfully.',
//   };
// };

const mongoose = require('mongoose');
const Student = require('../../students/models/Student');
const StudentFee = require('../models/StudentFee');
const FeeComponent = require('../../courses/models/FeeComponent');
const ConcessionMaster = require('../models/ConcessionMaster');
const InstallmentSurcharge = require('../models/InstallmentSurcharge');
const auditService = require('../../audit/services/auditService');

const MAX_INSTALLMENTS = 4;

// ----------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------
const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const round2 = (n) => Math.round(n * 100) / 100;

const distribute = (total, weights) => {
  const n = weights.length;
  const totalP = Math.round(total * 100);
  if (n <= 1) return [totalP / 100];

  const sumW = weights.reduce((s, w) => s + Number(w || 0), 0);
  const equal = !(sumW > 0);
  const parts = [];
  let used = 0;

  for (let i = 0; i < n - 1; i++) {
    const share = equal ? 1 / n : Number(weights[i] || 0) / sumW;
    const p = Math.round(totalP * share);
    parts.push(p);
    used += p;
  }

  parts.push(totalP - used);
  return parts.map((p) => p / 100);
};

const computeConcessionAmount = (baseAmount, concession) => {
  if (!concession) return 0;

  return concession.type === 'percentage'
    ? round2((baseAmount * concession.value) / 100)
    : round2(Math.min(concession.value, baseAmount));
};

const isApplicable = (concession, feeComponentId) => {
  if (!concession) return false;
  if (concession.applicable_to === 'all_fees') return true;

  return (
    Array.isArray(concession.specific_fee_ids) &&
    concession.specific_fee_ids.some(
      (id) => String(id) === String(feeComponentId)
    )
  );
};

const statusFor = (due, paid) => {
  if (paid >= due) return 'paid';
  if (paid > 0) return 'partial';
  return 'pending';
};

const addMonthsUTC = (date, n) => {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d;
};

const todayUTC = () => {
  const t = new Date();
  return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
};

// ----------------------------------------------------------------
// Build the COURSE-LEVEL schedule (only splittable components)
// ----------------------------------------------------------------
const buildCourseSchedule = (options, grossTotal) => {
  if (Array.isArray(options.installments) && options.installments.length > 0) {
    const list = options.installments;

    if (list.length > MAX_INSTALLMENTS) {
      throw createError(400, `Maximum ${MAX_INSTALLMENTS} installments allowed.`);
    }

    const schedule = list.map((r, i) => {
      const due = new Date(r.due_date || r.date);
      const amount = round2(Number(r.amount));

      if (Number.isNaN(due.getTime())) {
        throw createError(400, `Installment ${i + 1}: due date is invalid.`);
      }

      if (!(amount > 0)) {
        throw createError(400, `Installment ${i + 1}: amount must be greater than 0.`);
      }

      return { due_date: due, amount };
    });

    for (let i = 1; i < schedule.length; i++) {
      if (schedule[i].due_date <= schedule[i - 1].due_date) {
        throw createError(
          400,
          `Installment ${i + 1}: due date must be after installment ${i}.`
        );
      }
    }

    const sum = round2(schedule.reduce((s, r) => s + r.amount, 0));

    if (Math.abs(sum - grossTotal) > 0.01) {
      throw createError(
        400,
        `Installment amounts (${sum}) must equal the splittable total (${grossTotal}).`
      );
    }

    return schedule;
  }

  const n = Math.max(
    1,
    Math.min(
      MAX_INSTALLMENTS,
      parseInt(options.number_of_installments, 10) || 1
    )
  );

  const start = options.start_date
    ? new Date(options.start_date)
    : todayUTC();

  if (Number.isNaN(start.getTime())) {
    throw createError(400, 'start_date is invalid.');
  }

  const amounts = distribute(grossTotal, new Array(n).fill(1));
  const schedule = [];

  for (let i = 0; i < n; i++) {
    schedule.push({
      due_date: addMonthsUTC(start, i),
      amount: amounts[i],
    });
  }

  return schedule;
};

// ----------------------------------------------------------------
// Split a course-level schedule across splittable components
// ----------------------------------------------------------------
const splitScheduleAcrossComponents = (schedule, componentNets) => {
  if (componentNets.length === 0) return [];

  const grandNet = round2(
    componentNets.reduce((s, c) => s + c.net, 0)
  );

  if (grandNet <= 0) {
    throw createError(400, 'Splittable total must be greater than zero.');
  }

  if (componentNets.length === 1) {
    return [{
      comp: componentNets[0].comp,
      net: componentNets[0].net,
      rows: schedule,
    }];
  }

  const targets = componentNets.map((c) => round2(c.net));
  const drift = round2(
    grandNet - targets.reduce((a, b) => a + b, 0)
  );

  targets[targets.length - 1] = round2(
    targets[targets.length - 1] + drift
  );

  return componentNets.map((c, ci) => {
    const target = targets[ci];
    const weight = target / grandNet;

    const rows = schedule.map((inst) => ({
      due_date: inst.due_date,
      amount: round2(inst.amount * weight),
    }));

    const colSum = round2(
      rows.reduce((s, r) => s + r.amount, 0)
    );

    rows[rows.length - 1].amount = round2(
      rows[rows.length - 1].amount + (target - colSum)
    );

    return {
      comp: c.comp,
      net: target,
      rows,
    };
  });
};

// ----------------------------------------------------------------
// Resolve components → rule + gate + net
// ----------------------------------------------------------------
async function resolveComponents(courseId, concession) {
  const components = await FeeComponent.find({
    course_id: courseId,
    status: 'active',
  }).populate('fee_category_id');

  if (components.length === 0) {
    throw createError(400, 'No active fee components for this course.');
  }

  return components.map((comp) => {
    const gross = round2(Number(comp.one_time_amount));

    const concessionAmount = isApplicable(concession, comp._id)
      ? computeConcessionAmount(gross, concession)
      : 0;

    const net = round2(gross - concessionAmount);

    const rule =
      comp.payment_rule ||
      (comp.fee_category_id &&
        comp.fee_category_id.default_payment_rule) ||
      'splittable';

    const isGate =
      comp.is_eligibility_gate !== null
        ? !!comp.is_eligibility_gate
        : !!(
            comp.fee_category_id &&
            comp.fee_category_id.is_eligibility_gate
          );

    return {
      comp,
      gross,
      concessionAmount,
      net,
      rule,
      isGate,
    };
  });
}

// ----------------------------------------------------------------
// Generate plan
// ----------------------------------------------------------------
exports.generateWithInstallments = async (
  studentId,
  courseId,
  options = {},
  adminId = null,
  ip = null
) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw createError(400, 'Invalid student ID.');
  }

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw createError(400, 'Invalid course ID.');
  }

  const student = await Student.findById(studentId);

  if (!student) {
    throw createError(404, 'Student not found.');
  }

  if (
    student.lifecycle_stage === 'admission' ||
    student.lifecycle_stage === 'documents'
  ) {
    student.lifecycle_stage = 'fees';
    student.stage_status = 'in_progress';
    await student.save();
  }

  // Concession
  let concession = null;

  if (options.concession_id) {
    if (!mongoose.Types.ObjectId.isValid(options.concession_id)) {
      throw createError(400, 'Invalid concession ID.');
    }

    concession = await ConcessionMaster.findById(options.concession_id);

    if (!concession || concession.status !== 'active') {
      throw createError(404, 'Concession not found or inactive.');
    }
  } else if (student.concession_id) {
    // Fallback: Check if student already has a concession applied at admission
    concession = await ConcessionMaster.findById(student.concession_id);
    if (concession && concession.status !== 'active') {
      concession = null;
    }
  }

  // Resolve components
  const resolved = await resolveComponents(courseId, concession);

  const splittable = resolved.filter((c) => c.rule === 'splittable');
  const singles = resolved.filter((c) => c.rule === 'single');

  const splittableNet = round2(
    splittable.reduce((s, c) => s + c.net, 0)
  );

  // Installment count
  let count;

  if (
    Array.isArray(options.installments) &&
    options.installments.length > 0
  ) {
    count = options.installments.length;
  } else {
    count = Math.max(
      1,
      Math.min(
        MAX_INSTALLMENTS,
        parseInt(options.number_of_installments, 10) || 1
      )
    );
  }

  // If no splittable components, only 1 installment allowed
  if (splittable.length === 0 && count !== 1) {
    throw createError(
      400,
      'There are no splittable components; only 1 installment is allowed.'
    );
  }

  // Surcharge
  const surcharge =
    count >= 2
      ? await InstallmentSurcharge.amountFor(count)
      : 0;

  // Build course schedule against splittableNet only
  // (surcharge is separate)
  let courseSchedule = [];

  if (splittable.length > 0) {
    courseSchedule = buildCourseSchedule(options, splittableNet);
  }
  
  // Split across splittable components
  const splittableBlocks = splitScheduleAcrossComponents(
    courseSchedule,
    splittable
  );

  // Sanity
  for (const block of splittableBlocks) {
    const colSum = round2(
      block.rows.reduce((s, r) => s + r.amount, 0)
    );

    if (Math.abs(colSum - block.net) > 0.01) {
      throw createError(
        500,
        `Internal split mismatch for component ${block.comp.name}.`
      );
    }
  }

  // Build rows
  const allRows = [];

  // 1) Splittable rows
  for (const block of splittableBlocks) {
    const meta = splittable.find(
      (c) => String(c.comp._id) === String(block.comp._id)
    );

    block.rows.forEach((r, idx) => {
      // ✅ FIX: Distribute the concession across all installments proportionally
      // This ensures every row shows original_amount and concession_amount
      const rowOriginal = round2(r.amount + (block.net > 0 ? (meta.concessionAmount * (r.amount / block.net)) : 0));
      const rowConcession = round2(rowOriginal - r.amount);

      allRows.push({
        student_id: studentId,
        course_id: courseId,
        fee_component_id: block.comp._id,
        fee_name: block.comp.name,
        is_surcharge: false,
        is_eligibility_gate: meta.isGate,
        
        // ✅ Applied per-row concession logic
        original_amount: rowOriginal,
        concession_id: concession ? concession._id : null,
        concession_amount: rowConcession,
        concession_reason: concession ? concession.name : null,
        
        amount_due: r.amount,
        amount_paid: 0,
        installment_number: idx + 1,
        total_installments: block.rows.length,
        due_date: r.due_date,
        required_for_exam: block.comp.required_for_exam,
        status: 'pending',
      });
    });
  }

  // 2) Single-installment components
  for (const c of singles) {
    allRows.push({
      student_id: studentId,
      course_id: courseId,
      fee_component_id: c.comp._id,
      fee_name: c.comp.name,
      is_surcharge: false,
      is_eligibility_gate: c.isGate,
      original_amount: c.gross,
      concession_id: concession ? concession._id : null,
      concession_amount: c.concessionAmount,
      concession_reason: concession ? concession.name : null,
      amount_due: c.net,
      amount_paid: 0,
      installment_number: 1,
      total_installments: 1,
      due_date: options.start_date
        ? new Date(options.start_date)
        : todayUTC(),
      required_for_exam: c.comp.required_for_exam,
      status: 'pending',
    });
  }

  // 3) Surcharge row
  if (surcharge > 0) {
    allRows.push({
      student_id: studentId,
      course_id: courseId,
      fee_component_id: null,
      fee_name: `Installment Surcharge (${count} installments)`,
      is_surcharge: true,
      is_eligibility_gate: false,
      original_amount: surcharge,
      concession_id: null,
      concession_amount: 0,
      concession_reason: null,
      amount_due: surcharge,
      amount_paid: 0,
      installment_number: 1,
      total_installments: 1,
      due_date:
        courseSchedule.length > 0
          ? courseSchedule[0].due_date
          : options.start_date
            ? new Date(options.start_date)
            : todayUTC(),
      required_for_exam: false,
      status: 'pending',
    });
  }

  // Block regeneration if paid
  const paid = await StudentFee.findOne({
    student_id: studentId,
    course_id: courseId,
    amount_paid: { $gt: 0 },
  });

  if (paid) {
    throw createError(
      409,
      'Cannot regenerate a payment plan after payments have been recorded.'
    );
  }

  // // Transaction
  // const session = await mongoose.startSession();

  // try {
  //   await session.withTransaction(async () => {
  //     await StudentFee.deleteMany(
  //       {
  //         student_id: studentId,
  //         course_id: courseId,
  //         amount_paid: 0,
  //       },
  //       { session }
  //     );

  //     await StudentFee.insertMany(allRows, { session });
  //   });
  // } finally {
  //   session.endSession();
  // }
    // No-transaction version: insert the new rows first, then delete the old
  // unpaid rows. If anything fails, the new rows are removed and the old
  // ledger stays exactly as it was.
  const oldRows = await StudentFee.find({
    student_id: studentId,
    course_id: courseId,
    amount_paid: 0,
  })
    .select('_id')
    .lean();

  const oldIds = oldRows.map((r) => r._id);

  // give every new row its _id up front so we can remove them on failure
  const newIds = allRows.map((row) => {
    row._id = new mongoose.Types.ObjectId();
    return row._id;
  });

  try {
    await StudentFee.insertMany(allRows);

    if (oldIds.length) {
      await StudentFee.deleteMany({ _id: { $in: oldIds } });
    }
  } catch (err) {
    try {
      await StudentFee.deleteMany({ _id: { $in: newIds } });
    } catch (cleanupErr) {
      console.error('REGENERATE_LEDGER_CLEANUP_FAILED:', cleanupErr);
    }
    throw err;
  }

  if (adminId) {
    await auditService.logAction({
      userId: adminId,
      action: 'GENERATE_FEE_LEDGER',
      entity: 'StudentFee',
      entityId: studentId,
      oldValues: null,
      newValues: {
        student_id: studentId,
        course_id: courseId,
        total_rows: allRows.length,
        splittable_net: splittableNet,
        surcharge,
        installment_count: count,
        concession_id: concession ? concession._id : null,
      },
      ip,
    });
  }

  return StudentFee.find({
    student_id: studentId,
    course_id: courseId,
  }).sort({
    is_surcharge: 1,
    fee_component_id: 1,
    installment_number: 1,
  });
};

// ----------------------------------------------------------------
// Summary
// ----------------------------------------------------------------
exports.getInstallmentSummary = async (studentId) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw createError(400, 'Invalid student ID.');
  }

  const fees = await StudentFee.find({
    student_id: studentId,
  })
    .populate('course_id', 'name')
    .populate('concession_id', 'name code')
    .sort({
      is_surcharge: 1,
      fee_component_id: 1,
      installment_number: 1,
    });

  if (!fees || fees.length === 0) {
    throw createError(404, 'No fee records found for this student.');
  }

  const grouped = {};

  fees.forEach((fee) => {
    // Surcharge rows grouped under their own key
    const key = fee.is_surcharge
      ? '__surcharge__'
      : String(fee.fee_component_id);

    if (!grouped[key]) {
      grouped[key] = {
        fee_component_id: fee.fee_component_id || null,
        fee_name: fee.fee_name,
        course: fee.course_id ? fee.course_id.name : null,
        is_surcharge: !!fee.is_surcharge,
        is_eligibility_gate: !!fee.is_eligibility_gate,
        original_amount: 0,
        concession_amount: 0,
        concession_name: null,
        total_installments: fee.total_installments,
        installments: [],
      };
    }

    if (fee.installment_number === 1) {
      grouped[key].original_amount = fee.original_amount || 0;
      grouped[key].concession_amount = fee.concession_amount || 0;
      grouped[key].concession_name =
        fee.concession_id ? fee.concession_id.name : null;
    }

    grouped[key].installments.push({
      _id: fee._id,
      installment_number: fee.installment_number,
      amount_due: fee.amount_due,
      amount_paid: fee.amount_paid,
      balance: Math.max(
        0,
        round2(fee.amount_due - fee.amount_paid)
      ),
      due_date: fee.due_date,
      status: fee.status,
      required_for_exam: fee.required_for_exam,
    });
  });

  let totalOriginal = 0;
  let totalConcession = 0;
  let totalDue = 0;
  let totalPaid = 0;

  const componentSummaries = Object.values(grouped).map((c) => {
    const cDue = c.installments.reduce(
      (s, i) => s + Number(i.amount_due || 0),
      0
    );

    const cPaid = c.installments.reduce(
      (s, i) => s + Number(i.amount_paid || 0),
      0
    );

    const cBalance = Math.max(0, round2(cDue - cPaid));

    totalOriginal += Number(c.original_amount || 0);
    totalConcession += Number(c.concession_amount || 0);
    totalDue += cDue;
    totalPaid += cPaid;

    return {
      ...c,
      component_due: round2(cDue),
      component_paid: round2(cPaid),
      component_balance: cBalance,
    };
  });

  // Plan count is stored on every StudentFee row.
  const installmentCount = fees.reduce(
    (max, fee) =>
      Math.max(max, Number(fee.total_installments || 1)),
    1
  );

  const paymentPlan =
    installmentCount > 1 ? 'installments' : 'one_time';

  // Aggregate all fee-component rows belonging to the same installment.
  const installmentGroups = new Map();

  fees.forEach((fee) => {
    const no = Number(fee.installment_number || 1);
    const due = round2(Number(fee.amount_due || 0));
    const paid = round2(Number(fee.amount_paid || 0));
    const balance = Math.max(0, round2(due - paid));

    if (!installmentGroups.has(no)) {
      installmentGroups.set(no, {
        installment_no: no,
        installment_number: no,
        amount_due: 0,
        amount_paid: 0,
        balance: 0,
        due_date: fee.due_date || null,
        status: 'pending',
        items: [],
      });
    }

    const item = installmentGroups.get(no);

    item.amount_due = round2(item.amount_due + due);
    item.amount_paid = round2(item.amount_paid + paid);
    item.balance = round2(item.balance + balance);

    if (
      fee.due_date &&
      (!item.due_date ||
        new Date(fee.due_date) < new Date(item.due_date))
    ) {
      item.due_date = fee.due_date;
    }

    item.items.push({
      id: fee._id,
      fee_component_id: fee.fee_component_id || null,
      fee_name: fee.fee_name,
      is_surcharge: !!fee.is_surcharge,
      amount_due: due,
      amount_paid: paid,
      balance,
      due_date: fee.due_date || null,
      status: fee.status,
    });
  });
  
  const installments = Array.from(installmentGroups.values())
    .map((item) => ({
      ...item,
      amount_due: round2(item.amount_due),
      amount_paid: round2(item.amount_paid),
      balance: round2(item.balance),
      status:
        item.balance <= 0
          ? 'paid'
          : item.amount_paid > 0
            ? 'partial'
            : 'pending',
    }))
    .sort((a, b) => a.installment_no - b.installment_no);

  const next =
    installments.find((item) => item.balance > 0) || null;

  const totalBalance = Math.max(
    0,
    round2(totalDue - totalPaid)
  );

  return {
    student_id: studentId,

    paymentPlan,
    payment_plan: paymentPlan,
    plan_type: paymentPlan,
    installment_count: installmentCount,

    totals: {
      original: round2(totalOriginal),
      concession: round2(totalConcession),
      due: round2(totalDue),
      paid: round2(totalPaid),
      balance: totalBalance,
    },

    // Top-level fields for Collect Payment frontend
    totalDue: round2(totalDue),
    totalPaid: round2(totalPaid),
    balance: totalBalance,

    installments,
    next,

    components: componentSummaries,

    // Flat ledger for existing consumers
    ledger: fees.map((fee) => ({
      _id: fee._id,
      student_id: fee.student_id,
      course_id: fee.course_id,
      fee_component_id: fee.fee_component_id || null,
      fee_name: fee.fee_name,
      is_surcharge: !!fee.is_surcharge,
      installment_number: fee.installment_number,
      total_installments: fee.total_installments,
      amount_due: Number(fee.amount_due || 0),
      amount_paid: Number(fee.amount_paid || 0),
      balance: Math.max(
        0,
        round2(
          Number(fee.amount_due || 0) -
          Number(fee.amount_paid || 0)
        )
      ),
      due_date: fee.due_date || null,
      status: fee.status,
      required_for_exam: fee.required_for_exam,
    })),
  };
};

// ----------------------------------------------------------------
// Apply concession (unchanged logic, uses original_amount)
// ----------------------------------------------------------------
exports.applyConcession = async (
  studentId,
  concessionId,
  adminId,
  ip = null
) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw createError(400, 'Invalid student ID.');
  }

  if (!mongoose.Types.ObjectId.isValid(concessionId)) {
    throw createError(400, 'Invalid concession ID.');
  }

  const student = await Student.findById(studentId);

  if (!student) {
    throw createError(404, 'Student not found.');
  }

  const concession = await ConcessionMaster.findById(concessionId);

  if (!concession || concession.status !== 'active') {
    throw createError(404, 'Concession not found or inactive.');
  }

  const paid = await StudentFee.findOne({
    student_id: studentId,
    amount_paid: { $gt: 0 },
  });

  if (paid) {
    throw createError(
      400,
      'Cannot apply concession after payment has been made.'
    );
  }

  const fees = await StudentFee.find({
    student_id: studentId,
    status: { $in: ['pending', 'partial'] },
    is_surcharge: { $ne: true },
  }).sort({
    fee_component_id: 1,
    installment_number: 1,
  });

  if (fees.length === 0) {
    throw createError(
      400,
      'No pending fees to apply concession to.'
    );
  }

  const grouped = {};

  fees.forEach((f) => {
    const key = String(f.fee_component_id);

    if (!grouped[key]) {
      grouped[key] = [];
    }

    grouped[key].push(f);
  });

  let updatedCount = 0;

  for (const [compId, rows] of Object.entries(grouped)) {
    if (!isApplicable(concession, compId)) continue;

    const first = rows[0];

    const baseAmount =
      first.original_amount > 0
        ? round2(first.original_amount)
        : round2(
            rows.reduce((s, r) => s + r.amount_due, 0)
          );

    const concessionAmount = computeConcessionAmount(
      baseAmount,
      concession
    );

    const netTotal = round2(
      baseAmount - concessionAmount
    );

    const weights = rows.map((r) => r.amount_due);
    const newAmounts = distribute(netTotal, weights);

    rows.forEach((r, idx) => {
      r.amount_due = newAmounts[idx];
      r.status = statusFor(r.amount_due, r.amount_paid);
      r.updated_by = adminId;

      if (r.installment_number === 1) {
        r.original_amount = baseAmount;
        r.concession_id = concession._id;
        r.concession_amount = concessionAmount;
        r.concession_reason = concession.name;
      }

      updatedCount++;
    });

    await Promise.all(rows.map((r) => r.save()));
  }

  student.concession_id = concession._id;
  student.concession_applied_at = new Date();
  student.concession_applied_by = adminId;

  await student.save();

  await auditService.logAction({
    userId: adminId,
    action: 'APPLY_CONCESSION',
    entity: 'Student',
    entityId: studentId,
    oldValues: null,
    newValues: {
      concession_id: concession._id,
      concession_name: concession.name,
      updated_rows: updatedCount,
    },
    ip,
  });

  return {
    message: `Concession "${concession.name}" applied successfully.`,
    concession: {
      id: concession._id,
      name: concession.name,
      type: concession.type,
      value: concession.value,
    },
    updated_installments: updatedCount,
  };
};

// ----------------------------------------------------------------
// Group concession
// ----------------------------------------------------------------
exports.applyGroupConcession = async (
  concessionId,
  studentIds,
  adminId,
  ip = null
) => {
  if (!mongoose.Types.ObjectId.isValid(concessionId)) {
    throw createError(400, 'Invalid concession ID.');
  }

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw createError(
      400,
      'student_ids must be a non-empty array.'
    );
  }

  const concession = await ConcessionMaster.findById(concessionId);

  if (!concession || concession.status !== 'active') {
    throw createError(404, 'Concession not found or inactive.');
  }

  const results = {
    success: [],
    failed: [],
  };

  for (const sid of studentIds) {
    try {
      const r = await exports.applyConcession(
        sid,
        concessionId,
        adminId,
        ip
      );

      results.success.push({
        student_id: sid,
        message: r.message,
      });
    } catch (err) {
      results.failed.push({
        student_id: sid,
        error: err.message,
      });
    }
  }

  return {
    message: `Applied to ${results.success.length} student(s). Failed: ${results.failed.length}.`,
    concession: {
      id: concession._id,
      name: concession.name,
    },
    results,
  };
};

// ----------------------------------------------------------------
// Remove concession
// ----------------------------------------------------------------
exports.removeConcession = async (
  studentId,
  adminId,
  ip = null
) => {
  if (!mongoose.Types.ObjectId.isValid(studentId)) {
    throw createError(400, 'Invalid student ID.');
  }

  const student = await Student.findById(studentId);

  if (!student) {
    throw createError(404, 'Student not found.');
  }

  const paid = await StudentFee.findOne({
    student_id: studentId,
    amount_paid: { $gt: 0 },
  });

  if (paid) {
    throw createError(
      400,
      'Cannot remove concession after payment has been made.'
    );
  }

  const fees = await StudentFee.find({
    student_id: studentId,
    status: { $in: ['pending', 'partial'] },
    is_surcharge: { $ne: true },
  }).sort({
    fee_component_id: 1,
    installment_number: 1,
  });

  if (fees.length === 0) {
    throw createError(
      400,
      'No pending fees to remove concession from.'
    );
  }

  const grouped = {};

  fees.forEach((f) => {
    const key = String(f.fee_component_id);

    if (!grouped[key]) {
      grouped[key] = [];
    }

    grouped[key].push(f);
  });

  for (const rows of Object.values(grouped)) {
    const first = rows[0];

    const baseAmount =
      first.original_amount > 0
        ? round2(first.original_amount)
        : round2(
            rows.reduce((s, r) => s + r.amount_due, 0) +
            (first.concession_amount || 0)
          );

    const weights = rows.map((r) => r.amount_due);
    const newAmounts = distribute(baseAmount, weights);

    rows.forEach((r, idx) => {
      r.amount_due = newAmounts[idx];
      r.status = statusFor(r.amount_due, r.amount_paid);
      r.updated_by = adminId;

      if (r.installment_number === 1) {
        r.original_amount = 0;
        r.concession_id = null;
        r.concession_amount = 0;
        r.concession_reason = null;
      }
    });

    await Promise.all(rows.map((r) => r.save()));
  }

  student.concession_id = null;
  student.concession_applied_at = null;
  student.concession_applied_by = null;

  await student.save();

  await auditService.logAction({
    userId: adminId,
    action: 'REMOVE_CONCESSION',
    entity: 'Student',
    entityId: studentId,
    oldValues: null,
    newValues: null,
    ip,
  });

  return {
    message: 'Concession removed successfully.',
  };
};