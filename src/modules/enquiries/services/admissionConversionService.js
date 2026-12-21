// const mongoose = require('mongoose');
// const crypto = require('crypto');

// const Enquiry = require('../models/Enquiry');
// const User = require('../../auth/models/User');
// const Role = require('../../rbac/models/Role');
// const Student = require('../../students/models/Student');
// const StudentFee = require('../../fees/models/StudentFee');
// const StudentStageHistory = require('../../students/models/StudentStageHistory');
// const StudentIdCounter = require('../../students/models/StudentIdCounter');
// const Course = require('../../courses/models/Course');
// const FeeComponent = require('../../courses/models/FeeComponent');
// const ConcessionMaster = require('../../fees/models/ConcessionMaster');
// const { validateGroupMembers } = require('./validateGroupMembers');
// const totalPlanService = require('../../courses/services/totalPlanService');

// function createError(statusCode, message) {
//   const error = new Error(message);
//   error.statusCode = statusCode;
//   return error;
// }

// function clean(value, fallback = '') {
//   if (value === undefined || value === null) return fallback;
//   return typeof value === 'string' ? value.trim() : value;
// }

// function pick(...values) {
//   return values.find(
//     (value) =>
//       value !== undefined &&
//       value !== null &&
//       !(typeof value === 'string' && value.trim() === '')
//   );
// }

// function roundCurrency(value) {
//   return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
// }

// // Installment plans live inside each fee component and every plan has its own id,
// // so the plan picked on the admission form only exists in ONE component.
// // These helpers find the picked plan and work out what each other component should use.
// function findChosenPlan(feeComponents, planId) {
//   for (const component of feeComponents) {
//     const plan = (component.installment_plans || []).find(
//       (item) => String(item._id) === String(planId)
//     );
//     if (plan) return plan;
//   }
//   return null;
// }

// // Returns the plan to use for one component, or null when the component has no
// // installment plans at all (it is then charged as a single payment).
// function resolvePlanForComponent(component, chosenPlan) {
//   const plans = component.installment_plans || [];

//   // 1. The component owns the chosen plan.
//   const exact = plans.find((item) => String(item._id) === String(chosenPlan._id));
//   if (exact) return exact;

//   // 2. Component cannot be split.
//   if (plans.length === 0) return null;

//   // 3. Same plan name (e.g. "2time"), then 4. same number of installments.
//   const name = String(chosenPlan.plan_name || '').trim().toLowerCase();
//   const byName = plans.find(
//     (item) => String(item.plan_name || '').trim().toLowerCase() === name
//   );
//   if (byName) return byName;

//   const byCount = plans.find(
//     (item) => Number(item.number_of_installments) === Number(chosenPlan.number_of_installments)
//   );
//   if (byCount) return byCount;

//   // 5. Split the component's own amount evenly using the chosen plan's schedule.
//   const count = Number(chosenPlan.number_of_installments);
//   const total = roundCurrency(Number(component.one_time_amount));
//   const each = roundCurrency(total / count);
//   const amounts = new Array(count).fill(each);
//   amounts[count - 1] = roundCurrency(total - each * (count - 1));

//   return {
//     plan_name: chosenPlan.plan_name,
//     number_of_installments: count,
//     total_amount: total,
//     installment_amounts: amounts,
//     due_days_from_start: chosenPlan.due_days_from_start || [],
//   };
// }

// function calculateConcessionAmount(baseAmount, concession, componentId) {
//   if (!concession) return 0;

//   const isApplicable =
//     concession.applicable_to === 'all_fees' ||
//     (
//       concession.applicable_to === 'specific_fees' &&
//       (concession.specific_fee_ids || []).some(
//         (id) => String(id) === String(componentId)
//       )
//     );

//   if (!isApplicable) return 0;

//   const base = Number(baseAmount);
//   const value = Number(concession.value);

//   if (!Number.isFinite(base) || base <= 0) return 0;

//   if (concession.type === 'percentage') {
//     return roundCurrency((base * value) / 100);
//   }

//   if (concession.type === 'fixed') {
//     return roundCurrency(Math.min(value, base));
//   }

//   return 0;
// }

// function buildAdmissionForm(data, enquiry) {
//   const form = data.admission_form || {};
//   const postal = form.postal_address || {};
//   const permanent = form.permanent_address || {};
//   const contact = form.contact_details || {};
//   const physical = form.physical_details || {};
//   const participation = physical.participation || {};
//   const declaration = form.declaration || {};
//   const office = form.office_use || {};
//   const documents = office.required_documents || {};

//   return {
//     fathers_name: clean(
//       pick(form.fathers_name, data.fathers_name, enquiry.fathers_name)
//     ),
//     mothers_name: clean(
//       pick(form.mothers_name, data.mothers_name, enquiry.mothers_name)
//     ),
//     religion: clean(
//       pick(form.religion, data.religion, enquiry.religion)
//     ),
//     caste: clean(
//       pick(form.caste, data.caste, enquiry.caste)
//     ),
//     category: clean(
//       pick(form.category, data.category, enquiry.category)
//     ),

//     postal_address: {
//       address: clean(
//         pick(
//           postal.address,
//           data.postal_address?.address,
//           enquiry.postal_address?.address
//         )
//       ),
//       pin: clean(
//         pick(
//           postal.pin,
//           data.postal_address?.pin,
//           enquiry.postal_address?.pin
//         )
//       ),
//     },

//     permanent_address: {
//       address: clean(
//         pick(
//           permanent.address,
//           data.permanent_address?.address,
//           enquiry.permanent_address?.address
//         )
//       ),
//       pin: clean(
//         pick(
//           permanent.pin,
//           data.permanent_address?.pin,
//           enquiry.permanent_address?.pin
//         )
//       ),
//     },

//     contact_details: {
//       contact_no: clean(
//         pick(
//           contact.contact_no,
//           data.contact_no,
//           enquiry.contact_no,
//           enquiry.phone_tel
//         )
//       ),
//       mobile_no: clean(
//         pick(
//           contact.mobile_no,
//           data.mobile_no,
//           enquiry.mobile,
//           enquiry.phone
//         )
//       ),
//       home_mobile_no: clean(
//         pick(
//           contact.home_mobile_no,
//           data.home_mobile_no,
//           enquiry.home_mobile_no
//         )
//       ),
//     },

//     aadhaar_number: clean(form.aadhaar_number, null),

//     academic_qualification:
//       form.academic_qualification ||
//       data.academic_qualification ||
//       enquiry.academic_qualification ||
//       [],

//     physical_details: {
//       blood_group: clean(pick(physical.blood_group)),
//       chest: clean(pick(physical.chest, enquiry.chest_cm)),
//       height: clean(pick(physical.height, enquiry.height_cm)),
//       weight: clean(pick(physical.weight, enquiry.weight_kg)),

//       participation: {
//         ncc: Boolean(participation.ncc),
//         nss: Boolean(participation.nss),
//         scout_guide: Boolean(participation.scout_guide),
//       },
//     },

//     images: {
//       student_photo: form.images?.student_photo || {},
//       student_signature: form.images?.student_signature || {},
//       parent_signature: form.images?.parent_signature || {},
//     },

//     declaration: {
//       place: clean(declaration.place),
//       date: declaration.date || null,
//     },

//     office_use: {
//       required_documents: {
//         passport_photographs: Boolean(documents.passport_photographs),
//         final_year_marksheet: Boolean(documents.final_year_marksheet),
//         degree_certificate: Boolean(documents.degree_certificate),
//         leaving_certificate: Boolean(documents.leaving_certificate),
//         experience_or_deputation_letter: Boolean(
//           documents.experience_or_deputation_letter
//         ),
//         domicile_certificate: Boolean(documents.domicile_certificate),
//         gap_certificate: Boolean(documents.gap_certificate),
//         caste_certificate: Boolean(documents.caste_certificate),
//         caste_validity_certificate: Boolean(
//           documents.caste_validity_certificate
//         ),
//         non_creamy_layer_certificate: Boolean(
//           documents.non_creamy_layer_certificate
//         ),
//         ssc_marksheet_certificate: Boolean(
//           documents.ssc_marksheet_certificate
//         ),
//         hsc_marksheet_certificate: Boolean(
//           documents.hsc_marksheet_certificate
//         ),
//       },

//       admission_decision: office.admission_decision || 'pending',
//     },
//   };
// }

// async function generateStudentId(year) {
//   const key = `student_id_${year}`;

//   const counter = await StudentIdCounter.findByIdAndUpdate(
//     key,
//     { $inc: { sequence: 1 } },
//     {
//       returnDocument: 'after',
//       upsert: true,
//       setDefaultsOnInsert: true,
//     }
//   );

//   const studentId = `FSC-${year}-${String(counter.sequence).padStart(4, '0')}`;

//   const existingStudent = await Student.findOne({
//     student_id: studentId,
//   }).select('_id');

//   if (existingStudent) {
//     const latestStudent = await Student.findOne({
//       student_id: new RegExp(`^FSC-${year}-`),
//     })
//       .sort({ student_id: -1 })
//       .select('student_id');

//     const match = latestStudent?.student_id?.match(/^FSC-\d+-(\d+)$/);
//     const latestSequence = match ? Number(match[1]) : 0;

//     await StudentIdCounter.findByIdAndUpdate(
//       key,
//       { $max: { sequence: latestSequence } },
//       { returnDocument: 'after' }
//     );

//     return generateStudentId(year);
//   }

//   return studentId;
// }

// // exports.convertEnquiryToAdmission = async (
// //   enquiryId,
// //   admissionData = {},
// //   staffUserId
// // ) => {
// //   if (!mongoose.isValidObjectId(enquiryId)) {
// //     throw createError(400, 'Invalid enquiry ID.');
// //   }

// //   if (!mongoose.isValidObjectId(staffUserId)) {
// //     throw createError(400, 'Invalid staff user ID.');
// //   }

// //   if (
// //     !admissionData ||
// //     typeof admissionData !== 'object' ||
// //     Array.isArray(admissionData)
// //   ) {
// //     throw createError(400, 'Invalid admission data.');
// //   }

// //   const enquiry = await Enquiry.findById(enquiryId);

// //   if (!enquiry) {
// //     throw createError(404, 'Enquiry not found.');
// //   }

// //   if (enquiry.converted_student_id) {
// //     throw createError(409, 'This enquiry has already been converted.');
// //   }

// //   if (enquiry.status !== 'interested') {
// //     throw createError(
// //       400,
// //       'Only interested enquiries can be converted into admissions.'
// //     );
// //   }

// //   // 1. Course selection.
// //   // Keep course selection independent from group concession fetching.
// //   const selectedCourseId =
// //     admissionData.course_id || enquiry.course_interest_id;

// //   if (!selectedCourseId) {
// //     throw createError(400, 'Please select a course for admission.');
// //   }

// //   if (!mongoose.isValidObjectId(selectedCourseId)) {
// //     throw createError(400, 'Invalid course ID.');
// //   }

// //   const course = await Course.findById(selectedCourseId);

// //   if (!course || course.status !== 'active') {
// //     throw createError(400, 'Selected course is not available.');
// //   }

// //   // 2. Fee components.
// //   const feeComponents = await FeeComponent.find({
// //     course_id: course._id,
// //     status: 'active',
// //   });

// //   if (!feeComponents.length) {
// //     throw createError(
// //       400,
// //       'No active fee components are configured for this course.'
// //     );
// //   }
// //     // 2.1 Validate payment selection before creating student records.
// //   const paymentPlan = admissionData.payment_plan || 'one_time';

// //   if (!['one_time', 'installments'].includes(paymentPlan)) {
// //     throw createError(400, 'Invalid payment plan selected.');
// //   }

// //   let selectedInstallmentPlanName = null;

// //   if (paymentPlan === 'installments') {
// //     const selectedPlanId = admissionData.chosen_installment_plan_id;

// //     if (
// //       !selectedPlanId ||
// //       !mongoose.isValidObjectId(selectedPlanId)
// //     ) {
// //       throw createError(400, 'Please select a valid installment plan.');
// //     }

// //     // Get the selected plan name from the first active fee component.
// //     const selectedPlan = feeComponents[0].installment_plans.find(
// //       (item) => String(item._id) === String(selectedPlanId)
// //     );

// //     if (!selectedPlan) {
// //       throw createError(
// //         400,
// //         `Selected installment plan is not available for fee component: ${feeComponents[0].name}`
// //       );
// //     }

// //     selectedInstallmentPlanName = selectedPlan.plan_name;
// //   }
// //   // 3. Student role.
// //   const studentRole = await Role.findOne({ name: 'student' });

// //   if (!studentRole) {
// //     throw createError(
// //       500,
// //       'System error: Student role not found in database.'
// //     );
// //   }

// //   // 4. Extract admission details.
// //   const phone = clean(
// //     pick(
// //       admissionData.phone,
// //       admissionData.mobile_no,
// //       admissionData.admission_form?.contact_details?.mobile_no,
// //       enquiry.mobile,
// //       enquiry.phone,
// //       enquiry.phone_tel
// //     )
// //   );

// //   const fullName = clean(
// //     pick(admissionData.full_name, enquiry.name)
// //   );

// //   const dob = pick(
// //     admissionData.dob,
// //     admissionData.date_of_birth,
// //     enquiry.date_of_birth,
// //     enquiry.dob
// //   );

// //   const displayEmail =
// //     clean(
// //       pick(admissionData.email, enquiry.email),
// //       ''
// //     ).toLowerCase() || null;

// //   const admissionForm = buildAdmissionForm(admissionData, enquiry);

// //   const postalAddress = admissionForm.postal_address.address;
// //   const permanentAddress = admissionForm.permanent_address.address;

// //   const address = clean(
// //     pick(
// //       admissionData.address,
// //       postalAddress,
// //       permanentAddress,
// //       enquiry.address
// //     )
// //   );

// //   const qualification = clean(
// //     pick(
// //       admissionData.qualification,
// //       admissionForm.academic_qualification[0]?.examination_passed,
// //       enquiry.qualification
// //     )
// //   );

// //   // 5. Validations.
// //   if (!fullName) {
// //     throw createError(400, 'Student name is required.');
// //   }

// //   if (!phone) {
// //     throw createError(400, 'Student mobile number is required.');
// //   }

// //   if (!dob) {
// //     throw createError(400, 'Date of birth is required.');
// //   }

// //   if (!address) {
// //     throw createError(400, 'Student address is required.');
// //   }

// //   if (!qualification) {
// //     throw createError(400, 'Student qualification is required.');
// //   }

// //   if (
// //     admissionForm.aadhaar_number &&
// //     !/^[0-9]{12}$/.test(admissionForm.aadhaar_number)
// //   ) {
// //     throw createError(
// //       400,
// //       'Aadhaar number must contain exactly 12 digits.'
// //     );
// //   }

// //   // 6. Generate login email from the current admission phone.
// //   const normalizedPhone = String(phone).replace(/\D/g, '');

// //   if (!/^\d{10}$/.test(normalizedPhone)) {
// //     throw createError(400, 'Student mobile number must contain 10 digits.');
// //   }

// //   const syntheticEmail = `${normalizedPhone}@ims.com`;

// //   // 7. Check whether this login account already exists.
// //   const existingUser = await User.findOne({
// //     $or: [
// //       { email: syntheticEmail },
// //       { phone: normalizedPhone },
// //       { phone: phone },
// //     ],
// //   });

// //   if (existingUser) {
// //     throw createError(
// //       409,
// //       'A student account with this phone number already exists.'
// //     );
// //   }

// //   // --------------------------------------------------
// //   // 8. CHECK FOR AN EXISTING GROUP CONCESSION
// //   // --------------------------------------------------

// //   let groupContext = null;
// //   let groupLeaderUpdated = false;

// //   const existingGroupMember = await Student.findOne({
// //     group_enquiry_ids: enquiry._id,
// //   }).select(
// //     '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
// //   );

// //   if (existingGroupMember) {
// //     let groupLeader = existingGroupMember;

// //     // Resolve the original leader if the matched student
// //     // is itself a member of another group.
// //     if (groupLeader.group_leader_id) {
// //       groupLeader = await Student.findById(
// //         groupLeader.group_leader_id
// //       ).select(
// //         '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
// //       );
// //     }

// //     if (!groupLeader || !groupLeader.concession_id) {
// //       throw createError(
// //         409,
// //         'Existing group concession details could not be retrieved.'
// //       );
// //     }

// //     // Other enquiries, excluding the current enquiry.
// //     const otherEnquiryIds = (
// //       groupLeader.group_enquiry_ids || []
// //     ).filter(
// //       (id) => String(id) !== String(enquiry._id)
// //     );

// //     // Other admitted members.
// //     // The leader is added separately for validation.
// //     const otherStudentIds = (
// //       groupLeader.group_student_ids || []
// //     ).filter(
// //       (id) => String(id) !== String(groupLeader._id)
// //     );

// //     const groupValidation = await validateGroupMembers({
// //       enquiryIds: otherEnquiryIds,
// //       studentIds: [
// //         ...otherStudentIds,
// //         groupLeader._id,
// //       ],
// //       concessionId: groupLeader.concession_id,
// //     });

// //     if (!groupValidation.valid) {
// //       throw createError(
// //         400,
// //         groupValidation.errors.join('. ')
// //       );
// //     }

// //     groupContext = {
// //       leader: groupLeader,
// //       concession: groupValidation.concession,

// //       originalGroupEnquiryIds: [
// //         ...(groupLeader.group_enquiry_ids || []),
// //       ],

// //       originalGroupStudentIds: [
// //         ...(groupLeader.group_student_ids || []),
// //       ],
// //     };
// //   }

// //   // Resolve the concession to apply.
// //   // Existing group concession takes priority.
// //   let appliedConcession = groupContext?.concession || null;

// //   // For individual concessions, load the selected concession.
// //   if (!groupContext && admissionData.concession_applicable === 'yes') {
// //     const concessionId = admissionData.concession_id;

// //     if (!concessionId || !mongoose.isValidObjectId(concessionId)) {
// //       throw createError(400, 'Please select a valid concession.');
// //     }

// //     appliedConcession = await ConcessionMaster.findOne({
// //       _id: concessionId,
// //       status: 'active',
// //     });

// //     if (!appliedConcession) {
// //       throw createError(
// //         400,
// //         'Selected concession is not available or is inactive.'
// //       );
// //     }
// //   }

// //   const temporaryPassword = crypto.randomBytes(12).toString('base64url');

// //   let user;
// //   let student;
// //   let studentFeeRecords = [];

// //   try {
// //     // 9. Create User login account.
// //     user = await User.create({
// //       name: fullName,
// //       email: syntheticEmail,
// //       phone: phone,
// //       password: temporaryPassword,
// //       role: studentRole._id,
// //       is_active: true,
// //       must_change_password: true,
// //     });

// //     // 10. Generate student ID.
// //     const year = new Date().getFullYear();
// //     const studentId = await generateStudentId(year);

// //     // 11. Create Student record.
// //     student = await Student.create({
// //       student_id: studentId,
// //       user_id: user._id,
// //       full_name: fullName,
// //       dob: dob,
// //       phone: phone,

// //       email: displayEmail,

// //       address: address,
// //       guardian_name:
// //         admissionForm.fathers_name ||
// //         admissionData.guardian_name ||
// //         null,

// //       guardian_phone:
// //         admissionData.guardian_phone ||
// //         admissionForm.contact_details.home_mobile_no ||
// //         null,

// //       qualification: qualification,
// //       course_id: course._id,
// //       batch_id: null,
// //       source_enquiry_id: enquiry._id,
// // // const concessionAmount = calculateConcessionAmount(
// //       // Apply the existing group's concession.
// //       concession_id: appliedConcession
// //         ? appliedConcession._id
// //         : null,

// //       concession_applied_at: appliedConcession
// //         ? new Date()
// //         : null,

// //       concession_applied_by: appliedConcession
// //         ? staffUserId
// //         : null,

// //       // Keep the original leader.
// //       group_leader_id: groupContext
// //         ? groupContext.leader._id
// //         : null,

// //       // admission_form: admissionForm,
// //       // lifecycle_stage: 'admission',
// //       // stage_status: 'pending',
// //       admission_form: admissionForm,
// //       // Save admission-time payment selection.
// //       payment_plan: paymentPlan,

// //       chosen_installment_plan_id:
// //         paymentPlan === 'installments'
// //           ? admissionData.chosen_installment_plan_id
// //           : null,

// //       chosen_installment_plan_name:
// //         paymentPlan === 'installments'
// //           ? selectedInstallmentPlanName
// //           : null,

// // lifecycle_stage: 'admission',
// // stage_status: 'pending',
// //       status: 'active',
// //       admitted_on: new Date(),
// //       created_by: staffUserId,
// //     });

// //     // 12. Generate student fees.
// //     // const paymentPlan = admissionData.payment_plan || 'one_time';

// //     if (!['one_time', 'installments'].includes(paymentPlan)) {
// //       throw createError(400, 'Invalid payment plan selected.');
// //     }

// //     // ONE-TIME PAYMENT.
// //     if (paymentPlan === 'one_time') {
// //       const today = new Date();

// //       studentFeeRecords = feeComponents.map((component) => {
// //         const amount = Number(component.one_time_amount);

// //         if (!Number.isFinite(amount) || amount < 0) {
// //           throw createError(
// //             400,
// //             `Invalid one-time amount configured for fee component: ${component.name}`
// //           );
// //         }

// //         // const concessionAmount = calculateConcessionAmount(
// //         //   amount,
// //         //   groupContext?.concession,
// //         //   component._id
// //         // );
// //         const concessionAmount = calculateConcessionAmount(
// //   amount,
// //   appliedConcession,
// //   component._id
// // );

// //         return {
// //           student_id: student._id,
// //           course_id: course._id,
// //           fee_component_id: component._id,
// //           fee_name: component.name,

// //           original_amount: amount,
// //           concession_amount: concessionAmount,

// //           concession_id:
// //             concessionAmount > 0
// //               ? groupContext.concession._id
// //               : null,

// //           concession_reason:
// //             concessionAmount > 0
// //               ? groupContext.concession.name
// //               : null,

// //           amount_due: roundCurrency(amount - concessionAmount),
// //           amount_paid: 0,

// //           installment_number: 1,
// //           total_installments: 1,

// //           due_date: today,
// //           required_for_exam: component.required_for_exam,
// //           status: 'pending',
// //         };
// //       });
// //     }

// //     // INSTALLMENT PAYMENT.
// //     else {
// //       const selectedPlanId = admissionData.chosen_installment_plan_id;

// //       if (!selectedPlanId || !mongoose.isValidObjectId(selectedPlanId)) {
// //         throw createError(400, 'Please select a valid installment plan.');
// //       }

// //       studentFeeRecords = [];

// //       for (const component of feeComponents) {
// //         const plan = component.installment_plans.find(
// //           (item) => String(item._id) === String(selectedPlanId)
// //         );

// //         if (!plan) {
// //           throw createError(
// //             400,
// //             `Selected installment plan is not available for fee component: ${component.name}`
// //           );
// //         }

// //         if (
// //           !Array.isArray(plan.installment_amounts) ||
// //           plan.installment_amounts.length !== plan.number_of_installments
// //         ) {
// //           throw createError(
// //             400,
// //             `Invalid installment configuration for fee component: ${component.name}`
// //           );
// //         }

// //         const amounts = plan.installment_amounts.map(Number);

// //         if (
// //           amounts.some(
// //             (amount) => !Number.isFinite(amount) || amount < 0
// //           )
// //         ) {
// //           throw createError(
// //             400,
// //             `Invalid installment amount for fee component: ${component.name}`
// //           );
// //         }

// //         const total = amounts.reduce((sum, amount) => sum + amount, 0);

// //         if (Math.abs(total - Number(plan.total_amount)) > 0.01) {
// //           throw createError(
// //             400,
// //             `Installment amounts do not match the total for fee component: ${component.name}`
// //           );
// //         }

// //         const concessionAmount = calculateConcessionAmount(
// //           total,
// //           groupContext?.concession,
// //           component._id
// //         );

// //         const netTotal = roundCurrency(total - concessionAmount);

// //         let distributedAmount = 0;

// //         const discountedAmounts = amounts.map((amount, index) => {
// //           let discountedAmount;

// //           if (index === amounts.length - 1) {
// //             discountedAmount = roundCurrency(
// //               netTotal - distributedAmount
// //             );
// //           } else {
// //             discountedAmount = total > 0
// //               ? roundCurrency(netTotal * (amount / total))
// //               : 0;

// //             distributedAmount += discountedAmount;
// //           }

// //           return discountedAmount;
// //         });

// //         discountedAmounts.forEach((amount, index) => {
// //           const dueDays = Number(
// //             plan.due_days_from_start?.[index] || 0
// //           );

// //           const dueDate = new Date();
// //           dueDate.setDate(dueDate.getDate() + dueDays);

// //           studentFeeRecords.push({
// //             student_id: student._id,
// //             course_id: course._id,
// //             fee_component_id: component._id,
// //             fee_name: component.name,

// //             original_amount:
// //               index === 0 ? Number(plan.total_amount) : 0,

// //             // Store the full component concession on the first row.
// //             concession_amount:
// //               index === 0 ? concessionAmount : 0,

// //             concession_id:
// //               index === 0 && concessionAmount > 0
// //                 ? groupContext.concession._id
// //                 : null,

// //             concession_reason:
// //               index === 0 && concessionAmount > 0
// //                 ? groupContext.concession.name
// //                 : null,

// //             amount_due: amount,
// //             amount_paid: 0,

// //             installment_number: index + 1,
// //             total_installments: plan.number_of_installments,

// //             due_date: dueDate,
// //             required_for_exam: component.required_for_exam,
// //             status: 'pending',
// //           });
// //         });
// //       }
// //     }

// //     // 13. Insert generated fee records.
// //     await StudentFee.insertMany(studentFeeRecords);

// //     // 14. Create stage history.
// //     await StudentStageHistory.create({
// //       student_id: student._id,
// //       from_stage: null,
// //       to_stage: 'admission',
// //       stage_status: 'pending',
// //       changed_by: staffUserId,
// //       changed_at: new Date(),
// //       remarks: 'Initial admission through enquiry conversion.',
// //     });

// //     // --------------------------------------------------
// //     // 15. UPDATE THE ORIGINAL GROUP LEADER
// //     // --------------------------------------------------

// //     if (groupContext) {
// //       const leaderUpdate = await Student.updateOne(
// //         {
// //           _id: groupContext.leader._id,
// //           group_enquiry_ids: enquiry._id,
// //         },
// //         {
// //           $pull: {
// //             group_enquiry_ids: enquiry._id,
// //           },
// //           $addToSet: {
// //             group_student_ids: student._id,
// //           },
// //         }
// //       );

// //       if (!leaderUpdate.matchedCount) {
// //         throw createError(
// //           409,
// //           'The original group leader relationship could not be updated.'
// //         );
// //       }

// //       groupLeaderUpdated = true;
// //     }

// //     // 16. Link student to original enquiry.
// //     enquiry.converted_student_id = student._id;
// //     await enquiry.save();

// //   } catch (err) {
// //     // Restore the original group if conversion fails.
// //     if (groupLeaderUpdated && groupContext) {
// //       await Student.updateOne(
// //         { _id: groupContext.leader._id },
// //         {
// //           $set: {
// //             group_enquiry_ids:
// //               groupContext.originalGroupEnquiryIds,

// //             group_student_ids:
// //               groupContext.originalGroupStudentIds,
// //           },
// //         }
// //       ).catch(() => {});
// //     }

// //     // Rollback created student-related records.
// //     if (student?._id) {
// //       await StudentFee.deleteMany({
// //         student_id: student._id,
// //       }).catch(() => {});

// //       await StudentStageHistory.deleteMany({
// //         student_id: student._id,
// //       }).catch(() => {});

// //       await Student.findByIdAndDelete(student._id).catch(() => {});
// //     }

// //     if (user?._id) {
// //       await User.findByIdAndDelete(user._id).catch(() => {});
// //     }

// //     throw err;
// //   }

// //   // 17. Return conversion result.
// //   return {
// //     enquiry: {
// //       id: enquiry._id,
// //       status: enquiry.status,
// //       converted_student_id: student._id,
// //     },

// //     student: {
// //       id: student._id,
// //       student_id: student.student_id,
// //       full_name: student.full_name,
// //       email: student.email,
// //       course_id: student.course_id,
// //         payment_plan: student.payment_plan,
// //   chosen_installment_plan_id: student.chosen_installment_plan_id,
// //   chosen_installment_plan_name: student.chosen_installment_plan_name,
// //       lifecycle_stage: student.lifecycle_stage,
// //       concession_id: student.concession_id,
// //       group_leader_id: student.group_leader_id,
// //     },

// //     account: {
// //       email: syntheticEmail,
// //       phone: phone,
// //       temporary_password: temporaryPassword,
// //       must_change_password: true,
// //     },

// //     fees_generated: studentFeeRecords.length,
// //   };
// // };

// exports.convertEnquiryToAdmission = async (
//   enquiryId,
//   admissionData = {},
//   staffUserId
// ) => {
//   if (!mongoose.isValidObjectId(enquiryId)) {
//     throw createError(400, 'Invalid enquiry ID.');
//   }

//   if (!mongoose.isValidObjectId(staffUserId)) {
//     throw createError(400, 'Invalid staff user ID.');
//   }

//   if (
//     !admissionData ||
//     typeof admissionData !== 'object' ||
//     Array.isArray(admissionData)
//   ) {
//     throw createError(400, 'Invalid admission data.');
//   }

//   const enquiry = await Enquiry.findById(enquiryId);

//   if (!enquiry) {
//     throw createError(404, 'Enquiry not found.');
//   }

//   if (enquiry.converted_student_id) {
//     throw createError(409, 'This enquiry has already been converted.');
//   }

//   if (enquiry.status !== 'interested') {
//     throw createError(
//       400,
//       'Only interested enquiries can be converted into admissions.'
//     );
//   }

//   // 1. Course selection.
//   const selectedCourseId =
//     admissionData.course_id || enquiry.course_interest_id;

//   if (!selectedCourseId) {
//     throw createError(400, 'Please select a course for admission.');
//   }

//   if (!mongoose.isValidObjectId(selectedCourseId)) {
//     throw createError(400, 'Invalid course ID.');
//   }

//   const course = await Course.findById(selectedCourseId);

//   if (!course || course.status !== 'active') {
//     throw createError(400, 'Selected course is not available.');
//   }

//   // 2. Fee components.
//   const feeComponents = await FeeComponent.find({
//     course_id: course._id,
//     status: 'active',
//   }).populate('fee_category_id', 'default_payment_rule');

//   if (!feeComponents.length) {
//     throw createError(
//       400,
//       'No active fee components are configured for this course.'
//     );
//   }

//   // 2.1 Validate payment selection.
//   const paymentPlan = admissionData.payment_plan || 'one_time';

//   if (!['one_time', 'installments'].includes(paymentPlan)) {
//     throw createError(400, 'Invalid payment plan selected.');
//   }

//   let selectedInstallmentPlanName = null;

//   if (paymentPlan === 'installments') {
//     const selectedPlanId = admissionData.chosen_installment_plan_id;

//     if (
//       !selectedPlanId ||
//       !mongoose.isValidObjectId(selectedPlanId)
//     ) {
//       throw createError(400, 'Please select a valid installment plan.');
//     }

//     // Course-level (total fee) plan first, then the old per-component plans.
//     const selectedPlan =
//       totalPlanService.findCoursePlan(course, selectedPlanId) ||
//       findChosenPlan(feeComponents, selectedPlanId);

//     if (!selectedPlan) {
//       throw createError(
//         400,
//         'Selected installment plan was not found for this course.'
//       );
//     }

//     selectedInstallmentPlanName = selectedPlan.plan_name;
//   }

//   // 3. Student role.
//   const studentRole = await Role.findOne({ name: 'student' });

//   if (!studentRole) {
//     throw createError(
//       500,
//       'System error: Student role not found in database.'
//     );
//   }

//   // 4. Extract admission details.
//   const phone = clean(
//     pick(
//       admissionData.phone,
//       admissionData.mobile_no,
//       admissionData.admission_form?.contact_details?.mobile_no,
//       enquiry.mobile,
//       enquiry.phone,
//       enquiry.phone_tel
//     )
//   );

//   const fullName = clean(
//     pick(admissionData.full_name, enquiry.name)
//   );

//   const dob = pick(
//     admissionData.dob,
//     admissionData.date_of_birth,
//     enquiry.date_of_birth,
//     enquiry.dob
//   );

//   const displayEmail =
//     clean(
//       pick(admissionData.email, enquiry.email),
//       ''
//     ).toLowerCase() || null;

//   const admissionForm = buildAdmissionForm(admissionData, enquiry);

//   const postalAddress = admissionForm.postal_address.address;
//   const permanentAddress = admissionForm.permanent_address.address;

//   const address = clean(
//     pick(
//       admissionData.address,
//       postalAddress,
//       permanentAddress,
//       enquiry.address
//     )
//   );

//   const qualification = clean(
//     pick(
//       admissionData.qualification,
//       admissionForm.academic_qualification[0]?.examination_passed,
//       enquiry.qualification
//     )
//   );

//   // 5. Validations.
//   if (!fullName) {
//     throw createError(400, 'Student name is required.');
//   }

//   if (!phone) {
//     throw createError(400, 'Student mobile number is required.');
//   }

//   if (!dob) {
//     throw createError(400, 'Date of birth is required.');
//   }

//   if (!address) {
//     throw createError(400, 'Student address is required.');
//   }

//   if (!qualification) {
//     throw createError(400, 'Student qualification is required.');
//   }

//   if (
//     admissionForm.aadhaar_number &&
//     !/^[0-9]{12}$/.test(admissionForm.aadhaar_number)
//   ) {
//     throw createError(
//       400,
//       'Aadhaar number must contain exactly 12 digits.'
//     );
//   }

//   // 6. Generate login email.
//   const normalizedPhone = String(phone).replace(/\D/g, '');

//   if (!/^\d{10}$/.test(normalizedPhone)) {
//     throw createError(400, 'Student mobile number must contain 10 digits.');
//   }

//   const syntheticEmail = `${normalizedPhone}@ims.com`;

//   // 7. Check existing login account.
//   const existingUser = await User.findOne({
//     $or: [
//       { email: syntheticEmail },
//       { phone: normalizedPhone },
//       { phone: phone },
//     ],
//   });

//   if (existingUser) {
//     throw createError(
//       409,
//       'A student account with this phone number already exists.'
//     );
//   }

//   // 8. Check for existing group concession.
//   let groupContext = null;
//   let groupLeaderUpdated = false;

//   const existingGroupMember = await Student.findOne({
//     group_enquiry_ids: enquiry._id,
//   }).select(
//     '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
//   );

//   if (existingGroupMember) {
//     let groupLeader = existingGroupMember;

//     if (groupLeader.group_leader_id) {
//       groupLeader = await Student.findById(
//         groupLeader.group_leader_id
//       ).select(
//         '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
//       );
//     }

//     if (!groupLeader || !groupLeader.concession_id) {
//       throw createError(
//         409,
//         'Existing group concession details could not be retrieved.'
//       );
//     }

//     const otherEnquiryIds = (
//       groupLeader.group_enquiry_ids || []
//     ).filter(
//       (id) => String(id) !== String(enquiry._id)
//     );

//     const otherStudentIds = (
//       groupLeader.group_student_ids || []
//     ).filter(
//       (id) => String(id) !== String(groupLeader._id)
//     );

//     const groupValidation = await validateGroupMembers({
//       enquiryIds: otherEnquiryIds,
//       studentIds: [
//         ...otherStudentIds,
//         groupLeader._id,
//       ],
//       concessionId: groupLeader.concession_id,
//     });

//     if (!groupValidation.valid) {
//       throw createError(
//         400,
//         groupValidation.errors.join('. ')
//       );
//     }

//     groupContext = {
//       leader: groupLeader,
//       concession: groupValidation.concession,

//       originalGroupEnquiryIds: [
//         ...(groupLeader.group_enquiry_ids || []),
//       ],

//       originalGroupStudentIds: [
//         ...(groupLeader.group_student_ids || []),
//       ],
//     };
//   }

//   // 9. Resolve the concession to apply.
//   // Existing group concession takes priority.
//   let appliedConcession = groupContext?.concession || null;

//   if (!groupContext && admissionData.concession_applicable === 'yes') {
//     const concessionId = admissionData.concession_id;

//     if (
//       !concessionId ||
//       !mongoose.isValidObjectId(concessionId)
//     ) {
//       throw createError(400, 'Please select a valid concession.');
//     }

//     appliedConcession = await ConcessionMaster.findOne({
//       _id: concessionId,
//       status: 'active',
//     });

//     if (!appliedConcession) {
//       throw createError(
//         400,
//         'Selected concession is not available or is inactive.'
//       );
//     }
//   }

//   const temporaryPassword = crypto.randomBytes(12).toString('base64url');

//   let user;
//   let student;
//   let studentFeeRecords = [];

//   try {
//     // 10. Create User login account.
//     user = await User.create({
//       name: fullName,
//       email: syntheticEmail,
//       phone: phone,
//       password: temporaryPassword,
//       role: studentRole._id,
//       is_active: true,
//       must_change_password: true,
//     });

//     // 11. Generate student ID.
//     const year = new Date().getFullYear();
//     const studentId = await generateStudentId(year);

//     // 12. Create Student record.
//     student = await Student.create({
//       student_id: studentId,
//       user_id: user._id,
//       full_name: fullName,
//       dob: dob,
//       phone: phone,
//       email: displayEmail,
//       address: address,

//       guardian_name:
//         admissionForm.fathers_name ||
//         admissionData.guardian_name ||
//         null,

//       guardian_phone:
//         admissionData.guardian_phone ||
//         admissionForm.contact_details.home_mobile_no ||
//         null,

//       qualification: qualification,
//       course_id: course._id,
//       source_enquiry_id: enquiry._id,

//       // Individual or group concession.
//       concession_id: appliedConcession
//         ? appliedConcession._id
//         : null,

//       concession_applied_at: appliedConcession
//         ? new Date()
//         : null,

//       concession_applied_by: appliedConcession
//         ? staffUserId
//         : null,

//       group_leader_id: groupContext
//         ? groupContext.leader._id
//         : null,

//       admission_form: admissionForm,

//       payment_plan: paymentPlan,

//       chosen_installment_plan_id:
//         paymentPlan === 'installments'
//           ? admissionData.chosen_installment_plan_id
//           : null,

//       chosen_installment_plan_name:
//         paymentPlan === 'installments'
//           ? selectedInstallmentPlanName
//           : null,

//       lifecycle_stage: 'admission',
//       stage_status: 'pending',
//       status: 'active',
//       admitted_on: new Date(),
//       created_by: staffUserId,
//     });

//     // 13. Generate student fees.

//     // ONE-TIME PAYMENT.
//     if (paymentPlan === 'one_time') {
//       const today = new Date();

//       studentFeeRecords = feeComponents.map((component) => {
//         const amount = Number(component.one_time_amount);

//         if (!Number.isFinite(amount) || amount < 0) {
//           throw createError(
//             400,
//             `Invalid one-time amount configured for fee component: ${component.name}`
//           );
//         }

//         const concessionAmount = calculateConcessionAmount(
//           amount,
//           appliedConcession,
//           component._id
//         );

//         return {
//           student_id: student._id,
//           course_id: course._id,
//           fee_component_id: component._id,
//           fee_name: component.name,

//           original_amount: amount,
//           concession_amount: concessionAmount,

//           concession_id:
//             concessionAmount > 0
//               ? appliedConcession._id
//               : null,

//           concession_reason:
//             concessionAmount > 0
//               ? appliedConcession.name
//               : null,

//           amount_due: roundCurrency(amount - concessionAmount),
//           amount_paid: 0,

//           installment_number: 1,
//           total_installments: 1,

//           due_date: today,
//           required_for_exam: component.required_for_exam,
//           status: 'pending',
//         };
//       });
//     }

//     // INSTALLMENT PAYMENT.
//     else {
//       const selectedPlanId = admissionData.chosen_installment_plan_id;

//       if (
//         !selectedPlanId ||
//         !mongoose.isValidObjectId(selectedPlanId)
//       ) {
//         throw createError(400, 'Please select a valid installment plan.');
//       }

//       studentFeeRecords = [];

//       const coursePlan = totalPlanService.findCoursePlan(course, selectedPlanId);
//       const chosenPlan = coursePlan || findChosenPlan(feeComponents, selectedPlanId);

//       if (!chosenPlan) {
//         throw createError(
//           400,
//           'Selected installment plan was not found for this course.'
//         );
//       }

//       // Total-fee plan: every installment is split across ALL fee components.
//       if (coursePlan) {
//         studentFeeRecords = totalPlanService.buildTotalPlanFeeRows({
//           studentId: student._id,
//           courseId: course._id,
//           components: feeComponents,
//           plan: coursePlan,
//           concession: appliedConcession,
//           computeConcession: calculateConcessionAmount,
//           rowStyle: 'first_row',
//         });
//       }

//       for (const component of coursePlan ? [] : feeComponents) {
//         const plan = resolvePlanForComponent(component, chosenPlan);

//         // Component has no installment plans: charge it once.
//         if (!plan) {
//           const amount = roundCurrency(Number(component.one_time_amount));
//           const concessionAmount = calculateConcessionAmount(
//             amount,
//             appliedConcession,
//             component._id
//           );

//           studentFeeRecords.push({
//             student_id: student._id,
//             course_id: course._id,
//             fee_component_id: component._id,
//             fee_name: component.name,

//             original_amount: amount,
//             concession_amount: concessionAmount,
//             concession_id: concessionAmount > 0 ? appliedConcession._id : null,
//             concession_reason: concessionAmount > 0 ? appliedConcession.name : null,

//             amount_due: roundCurrency(amount - concessionAmount),
//             amount_paid: 0,

//             installment_number: 1,
//             total_installments: 1,

//             due_date: new Date(),
//             required_for_exam: component.required_for_exam,
//             status: 'pending',
//           });

//           continue;
//         }

//         if (
//           !Array.isArray(plan.installment_amounts) ||
//           plan.installment_amounts.length !== plan.number_of_installments
//         ) {
//           throw createError(
//             400,
//             `Invalid installment configuration for fee component: ${component.name}`
//           );
//         }

//         const amounts = plan.installment_amounts.map(Number);

//         if (
//           amounts.some(
//             (amount) => !Number.isFinite(amount) || amount < 0
//           )
//         ) {
//           throw createError(
//             400,
//             `Invalid installment amount for fee component: ${component.name}`
//           );
//         }

//         const total = amounts.reduce((sum, amount) => sum + amount, 0);

//         if (Math.abs(total - Number(plan.total_amount)) > 0.01) {
//           throw createError(
//             400,
//             `Installment amounts do not match the total for fee component: ${component.name}`
//           );
//         }

//         const concessionAmount = calculateConcessionAmount(
//           total,
//           appliedConcession,
//           component._id
//         );

//         const netTotal = roundCurrency(total - concessionAmount);

//         let distributedAmount = 0;

//         const discountedAmounts = amounts.map((amount, index) => {
//           let discountedAmount;

//           if (index === amounts.length - 1) {
//             discountedAmount = roundCurrency(
//               netTotal - distributedAmount
//             );
//           } else {
//             discountedAmount = total > 0
//               ? roundCurrency(netTotal * (amount / total))
//               : 0;

//             distributedAmount += discountedAmount;
//           }

//           return discountedAmount;
//         });

//         discountedAmounts.forEach((amount, index) => {
//           const dueDays = Number(
//             plan.due_days_from_start?.[index] || 0
//           );

//           const dueDate = new Date();
//           dueDate.setDate(dueDate.getDate() + dueDays);

//           studentFeeRecords.push({
//             student_id: student._id,
//             course_id: course._id,
//             fee_component_id: component._id,
//             fee_name: component.name,

//             original_amount:
//               index === 0 ? Number(plan.total_amount) : 0,

//             concession_amount:
//               index === 0 ? concessionAmount : 0,

//             concession_id:
//               index === 0 && concessionAmount > 0
//                 ? appliedConcession._id
//                 : null,

//             concession_reason:
//               index === 0 && concessionAmount > 0
//                 ? appliedConcession.name
//                 : null,

//             amount_due: amount,
//             amount_paid: 0,

//             installment_number: index + 1,
//             total_installments: plan.number_of_installments,

//             due_date: dueDate,
//             required_for_exam: component.required_for_exam,
//             status: 'pending',
//           });
//         });
//       }
//     }

//     // 14. Insert generated fee records.
//     await StudentFee.insertMany(studentFeeRecords);

//     // 15. Create stage history.
//     await StudentStageHistory.create({
//       student_id: student._id,
//       from_stage: null,
//       to_stage: 'admission',
//       stage_status: 'pending',
//       changed_by: staffUserId,
//       changed_at: new Date(),
//       remarks: 'Initial admission through enquiry conversion.',
//     });

//     // 16. Update original group leader.
//     if (groupContext) {
//       const leaderUpdate = await Student.updateOne(
//         {
//           _id: groupContext.leader._id,
//           group_enquiry_ids: enquiry._id,
//         },
//         {
//           $pull: {
//             group_enquiry_ids: enquiry._id,
//           },
//           $addToSet: {
//             group_student_ids: student._id,
//           },
//         }
//       );

//       if (!leaderUpdate.matchedCount) {
//         throw createError(
//           409,
//           'The original group leader relationship could not be updated.'
//         );
//       }

//       groupLeaderUpdated = true;
//     }

//     // 17. Link student to original enquiry.
//     enquiry.converted_student_id = student._id;
//     await enquiry.save();

//   } catch (err) {
//     // Restore the original group if conversion fails.
//     if (groupLeaderUpdated && groupContext) {
//       await Student.updateOne(
//         { _id: groupContext.leader._id },
//         {
//           $set: {
//             group_enquiry_ids:
//               groupContext.originalGroupEnquiryIds,

//             group_student_ids:
//               groupContext.originalGroupStudentIds,
//           },
//         }
//       ).catch(() => {});
//     }

//     // Rollback created records.
//     if (student?._id) {
//       await StudentFee.deleteMany({
//         student_id: student._id,
//       }).catch(() => {});

//       await StudentStageHistory.deleteMany({
//         student_id: student._id,
//       }).catch(() => {});

//       await Student.findByIdAndDelete(student._id).catch(() => {});
//     }

//     if (user?._id) {
//       await User.findByIdAndDelete(user._id).catch(() => {});
//     }

//     throw err;
//   }

//   // 18. Return conversion result.
//   return {
//     enquiry: {
//       id: enquiry._id,
//       status: enquiry.status,
//       converted_student_id: student._id,
//     },

//     student: {
//       id: student._id,
//       student_id: student.student_id,
//       full_name: student.full_name,
//       email: student.email,
//       course_id: student.course_id,

//       payment_plan: student.payment_plan,
//       chosen_installment_plan_id:
//         student.chosen_installment_plan_id,
//       chosen_installment_plan_name:
//         student.chosen_installment_plan_name,

//       lifecycle_stage: student.lifecycle_stage,
//       concession_id: student.concession_id,
//       group_leader_id: student.group_leader_id,
//     },

//     account: {
//       email: syntheticEmail,
//       phone: phone,
//       temporary_password: temporaryPassword,
//       must_change_password: true,
//     },

//     fees_generated: studentFeeRecords.length,
//   };
// };
const mongoose = require('mongoose');
const crypto = require('crypto');

const Enquiry = require('../models/Enquiry');
const User = require('../../auth/models/User');
const Role = require('../../rbac/models/Role');
const Student = require('../../students/models/Student');
const StudentFee = require('../../fees/models/StudentFee');
const StudentStageHistory = require('../../students/models/StudentStageHistory');
const StudentIdCounter = require('../../students/models/StudentIdCounter');
const Course = require('../../courses/models/Course');
const Batch = require('../../courses/models/Batch');
const FeeComponent = require('../../courses/models/FeeComponent');
const ConcessionMaster = require('../../fees/models/ConcessionMaster');
const { validateGroupMembers } = require('./validateGroupMembers');
const totalPlanService = require('../../courses/services/totalPlanService');

function createError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function clean(value, fallback = '') {
  if (value === undefined || value === null) return fallback;
  return typeof value === 'string' ? value.trim() : value;
}

function pick(...values) {
  return values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      !(typeof value === 'string' && value.trim() === '')
  );
}

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

// Installment plans live inside each fee component and every plan has its own id,
// so the plan picked on the admission form only exists in ONE component.
// These helpers find the picked plan and work out what each other component should use.
function findChosenPlan(feeComponents, planId) {
  for (const component of feeComponents) {
    const plan = (component.installment_plans || []).find(
      (item) => String(item._id) === String(planId)
    );
    if (plan) return plan;
  }
  return null;
}

// Returns the plan to use for one component, or null when the component has no
// installment plans at all (it is then charged as a single payment).
function resolvePlanForComponent(component, chosenPlan) {
  const plans = component.installment_plans || [];

  // 1. The component owns the chosen plan.
  const exact = plans.find((item) => String(item._id) === String(chosenPlan._id));
  if (exact) return exact;

  // 2. Component cannot be split.
  if (plans.length === 0) return null;

  // 3. Same plan name (e.g. "2time"), then 4. same number of installments.
  const name = String(chosenPlan.plan_name || '').trim().toLowerCase();
  const byName = plans.find(
    (item) => String(item.plan_name || '').trim().toLowerCase() === name
  );
  if (byName) return byName;

  const byCount = plans.find(
    (item) => Number(item.number_of_installments) === Number(chosenPlan.number_of_installments)
  );
  if (byCount) return byCount;

  // 5. Split the component's own amount evenly using the chosen plan's schedule.
  const count = Number(chosenPlan.number_of_installments);
  const total = roundCurrency(Number(component.one_time_amount));
  const each = roundCurrency(total / count);
  const amounts = new Array(count).fill(each);
  amounts[count - 1] = roundCurrency(total - each * (count - 1));

  return {
    plan_name: chosenPlan.plan_name,
    number_of_installments: count,
    total_amount: total,
    installment_amounts: amounts,
    due_days_from_start: chosenPlan.due_days_from_start || [],
  };
}

function calculateConcessionAmount(baseAmount, concession, componentId) {
  if (!concession) return 0;

  const isApplicable =
    concession.applicable_to === 'all_fees' ||
    (
      concession.applicable_to === 'specific_fees' &&
      (concession.specific_fee_ids || []).some(
        (id) => String(id) === String(componentId)
      )
    );

  if (!isApplicable) return 0;

  const base = Number(baseAmount);
  const value = Number(concession.value);

  if (!Number.isFinite(base) || base <= 0) return 0;

  if (concession.type === 'percentage') {
    return roundCurrency((base * value) / 100);
  }

  if (concession.type === 'fixed') {
    return roundCurrency(Math.min(value, base));
  }

  return 0;
}

function buildAdmissionForm(data, enquiry) {
  const form = data.admission_form || {};
  const postal = form.postal_address || {};
  const permanent = form.permanent_address || {};
  const contact = form.contact_details || {};
  const physical = form.physical_details || {};
  const participation = physical.participation || {};
  const declaration = form.declaration || {};
  const office = form.office_use || {};
  const documents = office.required_documents || {};

  return {
    fathers_name: clean(
      pick(form.fathers_name, data.fathers_name, enquiry.fathers_name)
    ),
    mothers_name: clean(
      pick(form.mothers_name, data.mothers_name, enquiry.mothers_name)
    ),
    religion: clean(
      pick(form.religion, data.religion, enquiry.religion)
    ),
    caste: clean(
      pick(form.caste, data.caste, enquiry.caste)
    ),
    category: clean(
      pick(form.category, data.category, enquiry.category)
    ),

    postal_address: {
      address: clean(
        pick(
          postal.address,
          data.postal_address?.address,
          enquiry.postal_address?.address
        )
      ),
      pin: clean(
        pick(
          postal.pin,
          data.postal_address?.pin,
          enquiry.postal_address?.pin
        )
      ),
    },

    permanent_address: {
      address: clean(
        pick(
          permanent.address,
          data.permanent_address?.address,
          enquiry.permanent_address?.address
        )
      ),
      pin: clean(
        pick(
          permanent.pin,
          data.permanent_address?.pin,
          enquiry.permanent_address?.pin
        )
      ),
    },

    contact_details: {
      contact_no: clean(
        pick(
          contact.contact_no,
          data.contact_no,
          enquiry.contact_no,
          enquiry.phone_tel
        )
      ),
      mobile_no: clean(
        pick(
          contact.mobile_no,
          data.mobile_no,
          enquiry.mobile,
          enquiry.phone
        )
      ),
      home_mobile_no: clean(
        pick(
          contact.home_mobile_no,
          data.home_mobile_no,
          enquiry.home_mobile_no
        )
      ),
    },

    aadhaar_number: clean(form.aadhaar_number, null),

    academic_qualification:
      form.academic_qualification ||
      data.academic_qualification ||
      enquiry.academic_qualification ||
      [],

    physical_details: {
      blood_group: clean(pick(physical.blood_group)),
      chest: clean(pick(physical.chest, enquiry.chest_cm)),
      height: clean(pick(physical.height, enquiry.height_cm)),
      weight: clean(pick(physical.weight, enquiry.weight_kg)),

      participation: {
        ncc: Boolean(participation.ncc),
        nss: Boolean(participation.nss),
        scout_guide: Boolean(participation.scout_guide),
      },
    },

    images: {
      student_photo: form.images?.student_photo || {},
      student_signature: form.images?.student_signature || {},
      parent_signature: form.images?.parent_signature || {},
    },

    declaration: {
      place: clean(declaration.place),
      date: declaration.date || null,
    },

    office_use: {
      required_documents: {
        passport_photographs: Boolean(documents.passport_photographs),
        final_year_marksheet: Boolean(documents.final_year_marksheet),
        degree_certificate: Boolean(documents.degree_certificate),
        leaving_certificate: Boolean(documents.leaving_certificate),
        experience_or_deputation_letter: Boolean(
          documents.experience_or_deputation_letter
        ),
        domicile_certificate: Boolean(documents.domicile_certificate),
        gap_certificate: Boolean(documents.gap_certificate),
        caste_certificate: Boolean(documents.caste_certificate),
        caste_validity_certificate: Boolean(
          documents.caste_validity_certificate
        ),
        non_creamy_layer_certificate: Boolean(
          documents.non_creamy_layer_certificate
        ),
        ssc_marksheet_certificate: Boolean(
          documents.ssc_marksheet_certificate
        ),
        hsc_marksheet_certificate: Boolean(
          documents.hsc_marksheet_certificate
        ),
      },

      admission_decision: office.admission_decision || 'pending',
    },
  };
}

async function generateStudentId(year) {
  const key = `student_id_${year}`;

  const counter = await StudentIdCounter.findByIdAndUpdate(
    key,
    { $inc: { sequence: 1 } },
    {
      returnDocument: 'after',
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  const studentId = `FSC-${year}-${String(counter.sequence).padStart(4, '0')}`;

  const existingStudent = await Student.findOne({
    student_id: studentId,
  }).select('_id');

  if (existingStudent) {
    const latestStudent = await Student.findOne({
      student_id: new RegExp(`^FSC-${year}-`),
    })
      .sort({ student_id: -1 })
      .select('student_id');

    const match = latestStudent?.student_id?.match(/^FSC-\d+-(\d+)$/);
    const latestSequence = match ? Number(match[1]) : 0;

    await StudentIdCounter.findByIdAndUpdate(
      key,
      { $max: { sequence: latestSequence } },
      { returnDocument: 'after' }
    );

    return generateStudentId(year);
  }

  return studentId;
}

// Resolve and validate batch for a course.
// If batchId is provided, validate it belongs to the course.
// If omitted, automatically pick the first active batch for the course.
async function resolveBatchForCourse(courseId, batchId = null) {
  if (batchId) {
    if (!mongoose.isValidObjectId(batchId)) {
      throw createError(400, 'Invalid batch ID.');
    }

    const batch = await Batch.findById(batchId);
    if (!batch) {
      throw createError(404, 'Selected batch not found.');
    }
    if (batch.status !== 'active') {
      throw createError(400, 'Selected batch is closed.');
    }
    if (String(batch.course_id) !== String(courseId)) {
      throw createError(
        400,
        'Selected batch does not belong to the selected course.'
      );
    }

    return batch._id;
  }

  const defaultBatch = await Batch.findOne({
    course_id: courseId,
    status: 'active',
  }).sort({ start_date: 1 });

  return defaultBatch ? defaultBatch._id : null;
}

exports.convertEnquiryToAdmission = async (
  enquiryId,
  admissionData = {},
  staffUserId
) => {
  if (!mongoose.isValidObjectId(enquiryId)) {
    throw createError(400, 'Invalid enquiry ID.');
  }

  if (!mongoose.isValidObjectId(staffUserId)) {
    throw createError(400, 'Invalid staff user ID.');
  }

  if (
    !admissionData ||
    typeof admissionData !== 'object' ||
    Array.isArray(admissionData)
  ) {
    throw createError(400, 'Invalid admission data.');
  }

  const enquiry = await Enquiry.findById(enquiryId);

  if (!enquiry) {
    throw createError(404, 'Enquiry not found.');
  }

  if (enquiry.converted_student_id) {
    throw createError(409, 'This enquiry has already been converted.');
  }

  if (enquiry.status !== 'interested') {
    throw createError(
      400,
      'Only interested enquiries can be converted into admissions.'
    );
  }

  // 1. Course selection.
  const selectedCourseId =
    admissionData.course_id || enquiry.course_interest_id;

  if (!selectedCourseId) {
    throw createError(400, 'Please select a course for admission.');
  }

  if (!mongoose.isValidObjectId(selectedCourseId)) {
    throw createError(400, 'Invalid course ID.');
  }

  const course = await Course.findById(selectedCourseId);

  if (!course || course.status !== 'active') {
    throw createError(400, 'Selected course is not available.');
  }

  // 1.1 Resolve batch (validates if passed, otherwise auto-picks active batch)
  const resolvedBatchId = await resolveBatchForCourse(
    course._id,
    admissionData.batch_id
  );

  // 2. Fee components.
  const feeComponents = await FeeComponent.find({
    course_id: course._id,
    status: 'active',
  }).populate('fee_category_id', 'default_payment_rule');

  if (!feeComponents.length) {
    throw createError(
      400,
      'No active fee components are configured for this course.'
    );
  }

  // 2.1 Validate payment selection.
  const paymentPlan = admissionData.payment_plan || 'one_time';

  if (!['one_time', 'installments'].includes(paymentPlan)) {
    throw createError(400, 'Invalid payment plan selected.');
  }

  let selectedInstallmentPlanName = null;

  if (paymentPlan === 'installments') {
    const selectedPlanId = admissionData.chosen_installment_plan_id;

    if (
      !selectedPlanId ||
      !mongoose.isValidObjectId(selectedPlanId)
    ) {
      throw createError(400, 'Please select a valid installment plan.');
    }

    // Course-level (total fee) plan first, then the old per-component plans.
    const selectedPlan =
      totalPlanService.findCoursePlan(course, selectedPlanId) ||
      findChosenPlan(feeComponents, selectedPlanId);

    if (!selectedPlan) {
      throw createError(
        400,
        'Selected installment plan was not found for this course.'
      );
    }

    selectedInstallmentPlanName = selectedPlan.plan_name;
  }

  // 3. Student role.
  const studentRole = await Role.findOne({ name: 'student' });

  if (!studentRole) {
    throw createError(
      500,
      'System error: Student role not found in database.'
    );
  }

  // 4. Extract admission details.
  const phone = clean(
    pick(
      admissionData.phone,
      admissionData.mobile_no,
      admissionData.admission_form?.contact_details?.mobile_no,
      enquiry.mobile,
      enquiry.phone,
      enquiry.phone_tel
    )
  );

  const fullName = clean(
    pick(admissionData.full_name, enquiry.name)
  );

  const dob = pick(
    admissionData.dob,
    admissionData.date_of_birth,
    enquiry.date_of_birth,
    enquiry.dob
  );

  const displayEmail =
    clean(
      pick(admissionData.email, enquiry.email),
      ''
    ).toLowerCase() || null;

  const admissionForm = buildAdmissionForm(admissionData, enquiry);

  const postalAddress = admissionForm.postal_address.address;
  const permanentAddress = admissionForm.permanent_address.address;

  const address = clean(
    pick(
      admissionData.address,
      postalAddress,
      permanentAddress,
      enquiry.address
    )
  );

  const qualification = clean(
    pick(
      admissionData.qualification,
      admissionForm.academic_qualification[0]?.examination_passed,
      enquiry.qualification
    )
  );

  // 5. Validations.
  if (!fullName) {
    throw createError(400, 'Student name is required.');
  }

  if (!phone) {
    throw createError(400, 'Student mobile number is required.');
  }

  if (!dob) {
    throw createError(400, 'Date of birth is required.');
  }

  if (!address) {
    throw createError(400, 'Student address is required.');
  }

  if (!qualification) {
    throw createError(400, 'Student qualification is required.');
  }

  if (
    admissionForm.aadhaar_number &&
    !/^[0-9]{12}$/.test(admissionForm.aadhaar_number)
  ) {
    throw createError(
      400,
      'Aadhaar number must contain exactly 12 digits.'
    );
  }

  // 6. Generate login email.
  const normalizedPhone = String(phone).replace(/\D/g, '');

  if (!/^\d{10}$/.test(normalizedPhone)) {
    throw createError(400, 'Student mobile number must contain 10 digits.');
  }

  const syntheticEmail = `${normalizedPhone}@ims.com`;

  // 7. Check existing login account.
  const existingUser = await User.findOne({
    $or: [
      { email: syntheticEmail },
      { phone: normalizedPhone },
      { phone: phone },
    ],
  });

  if (existingUser) {
    throw createError(
      409,
      'A student account with this phone number already exists.'
    );
  }

  // 8. Check for existing group concession.
  let groupContext = null;
  let groupLeaderUpdated = false;

  const existingGroupMember = await Student.findOne({
    group_enquiry_ids: enquiry._id,
  }).select(
    '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
  );

  if (existingGroupMember) {
    let groupLeader = existingGroupMember;

    if (groupLeader.group_leader_id) {
      groupLeader = await Student.findById(
        groupLeader.group_leader_id
      ).select(
        '_id student_id full_name concession_id group_enquiry_ids group_student_ids group_leader_id'
      );
    }

    if (!groupLeader || !groupLeader.concession_id) {
      throw createError(
        409,
        'Existing group concession details could not be retrieved.'
      );
    }

    const otherEnquiryIds = (
      groupLeader.group_enquiry_ids || []
    ).filter(
      (id) => String(id) !== String(enquiry._id)
    );

    const otherStudentIds = (
      groupLeader.group_student_ids || []
    ).filter(
      (id) => String(id) !== String(groupLeader._id)
    );

    const groupValidation = await validateGroupMembers({
      enquiryIds: otherEnquiryIds,
      studentIds: [
        ...otherStudentIds,
        groupLeader._id,
      ],
      concessionId: groupLeader.concession_id,
    });

    if (!groupValidation.valid) {
      throw createError(
        400,
        groupValidation.errors.join('. ')
      );
    }

    groupContext = {
      leader: groupLeader,
      concession: groupValidation.concession,

      originalGroupEnquiryIds: [
        ...(groupLeader.group_enquiry_ids || []),
      ],

      originalGroupStudentIds: [
        ...(groupLeader.group_student_ids || []),
      ],
    };
  }

  // 9. Resolve the concession to apply.
  let appliedConcession = groupContext?.concession || null;

  if (!groupContext && admissionData.concession_applicable === 'yes') {
    const concessionId = admissionData.concession_id;

    if (
      !concessionId ||
      !mongoose.isValidObjectId(concessionId)
    ) {
      throw createError(400, 'Please select a valid concession.');
    }

    appliedConcession = await ConcessionMaster.findOne({
      _id: concessionId,
      status: 'active',
    });

    if (!appliedConcession) {
      throw createError(
        400,
        'Selected concession is not available or is inactive.'
      );
    }
  }

  const temporaryPassword = crypto.randomBytes(12).toString('base64url');

  let user;
  let student;
  let studentFeeRecords = [];

  try {
    // 10. Create User login account.
    user = await User.create({
      name: fullName,
      email: syntheticEmail,
      phone: phone,
      password: temporaryPassword,
      role: studentRole._id,
      is_active: true,
      must_change_password: true,
    });

    // 11. Generate student ID.
    const year = new Date().getFullYear();
    const studentId = await generateStudentId(year);

    // 12. Create Student record.
    student = await Student.create({
      student_id: studentId,
      user_id: user._id,
      full_name: fullName,
      dob: dob,
      phone: phone,
      email: displayEmail,
      address: address,

      guardian_name:
        admissionForm.fathers_name ||
        admissionData.guardian_name ||
        null,

      guardian_phone:
        admissionData.guardian_phone ||
        admissionForm.contact_details.home_mobile_no ||
        null,

      qualification: qualification,
      course_id: course._id,
      batch_id: resolvedBatchId,
      source_enquiry_id: enquiry._id,

      concession_id: appliedConcession
        ? appliedConcession._id
        : null,

      concession_applied_at: appliedConcession
        ? new Date()
        : null,

      concession_applied_by: appliedConcession
        ? staffUserId
        : null,

      group_leader_id: groupContext
        ? groupContext.leader._id
        : null,

      admission_form: admissionForm,

      payment_plan: paymentPlan,

      chosen_installment_plan_id:
        paymentPlan === 'installments'
          ? admissionData.chosen_installment_plan_id
          : null,

      chosen_installment_plan_name:
        paymentPlan === 'installments'
          ? selectedInstallmentPlanName
          : null,

      lifecycle_stage: 'admission',
      stage_status: 'pending',
      status: 'active',
      admitted_on: new Date(),
      created_by: staffUserId,
    });

    // 13. Generate student fees.

    // ONE-TIME PAYMENT.
    if (paymentPlan === 'one_time') {
      const today = new Date();

      studentFeeRecords = feeComponents.map((component) => {
        const amount = Number(component.one_time_amount);

        if (!Number.isFinite(amount) || amount < 0) {
          throw createError(
            400,
            `Invalid one-time amount configured for fee component: ${component.name}`
          );
        }

        const concessionAmount = calculateConcessionAmount(
          amount,
          appliedConcession,
          component._id
        );

        return {
          student_id: student._id,
          course_id: course._id,
          fee_component_id: component._id,
          fee_name: component.name,

          original_amount: amount,
          concession_amount: concessionAmount,

          concession_id:
            concessionAmount > 0
              ? appliedConcession._id
              : null,

          concession_reason:
            concessionAmount > 0
              ? appliedConcession.name
              : null,

          amount_due: roundCurrency(amount - concessionAmount),
          amount_paid: 0,

          installment_number: 1,
          total_installments: 1,

          due_date: today,
          required_for_exam: component.required_for_exam,
          status: 'pending',
        };
      });
    }

    // INSTALLMENT PAYMENT.
    else {
      const selectedPlanId = admissionData.chosen_installment_plan_id;

      if (
        !selectedPlanId ||
        !mongoose.isValidObjectId(selectedPlanId)
      ) {
        throw createError(400, 'Please select a valid installment plan.');
      }

      studentFeeRecords = [];

      const coursePlan = totalPlanService.findCoursePlan(course, selectedPlanId);
      const chosenPlan = coursePlan || findChosenPlan(feeComponents, selectedPlanId);

      if (!chosenPlan) {
        throw createError(
          400,
          'Selected installment plan was not found for this course.'
        );
      }

      // Total-fee plan: every installment is split across ALL fee components.
      if (coursePlan) {
        studentFeeRecords = totalPlanService.buildTotalPlanFeeRows({
          studentId: student._id,
          courseId: course._id,
          components: feeComponents,
          plan: coursePlan,
          concession: appliedConcession,
          computeConcession: calculateConcessionAmount,
          rowStyle: 'first_row',
        });
      }

      for (const component of coursePlan ? [] : feeComponents) {
        const plan = resolvePlanForComponent(component, chosenPlan);

        // Component has no installment plans: charge it once.
        if (!plan) {
          const amount = roundCurrency(Number(component.one_time_amount));
          const concessionAmount = calculateConcessionAmount(
            amount,
            appliedConcession,
            component._id
          );

          studentFeeRecords.push({
            student_id: student._id,
            course_id: course._id,
            fee_component_id: component._id,
            fee_name: component.name,

            original_amount: amount,
            concession_amount: concessionAmount,
            concession_id: concessionAmount > 0 ? appliedConcession._id : null,
            concession_reason: concessionAmount > 0 ? appliedConcession.name : null,

            amount_due: roundCurrency(amount - concessionAmount),
            amount_paid: 0,

            installment_number: 1,
            total_installments: 1,

            due_date: new Date(),
            required_for_exam: component.required_for_exam,
            status: 'pending',
          });

          continue;
        }

        if (
          !Array.isArray(plan.installment_amounts) ||
          plan.installment_amounts.length !== plan.number_of_installments
        ) {
          throw createError(
            400,
            `Invalid installment configuration for fee component: ${component.name}`
          );
        }

        const amounts = plan.installment_amounts.map(Number);

        if (
          amounts.some(
            (amount) => !Number.isFinite(amount) || amount < 0
          )
        ) {
          throw createError(
            400,
            `Invalid installment amount for fee component: ${component.name}`
          );
        }

        const total = amounts.reduce((sum, amount) => sum + amount, 0);

        if (Math.abs(total - Number(plan.total_amount)) > 0.01) {
          throw createError(
            400,
            `Installment amounts do not match the total for fee component: ${component.name}`
          );
        }

        const concessionAmount = calculateConcessionAmount(
          total,
          appliedConcession,
          component._id
        );

        const netTotal = roundCurrency(total - concessionAmount);

        let distributedAmount = 0;

        const discountedAmounts = amounts.map((amount, index) => {
          let discountedAmount;

          if (index === amounts.length - 1) {
            discountedAmount = roundCurrency(
              netTotal - distributedAmount
            );
          } else {
            discountedAmount = total > 0
              ? roundCurrency(netTotal * (amount / total))
              : 0;

            distributedAmount += discountedAmount;
          }

          return discountedAmount;
        });

        discountedAmounts.forEach((amount, index) => {
          const dueDays = Number(
            plan.due_days_from_start?.[index] || 0
          );

          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + dueDays);

          studentFeeRecords.push({
            student_id: student._id,
            course_id: course._id,
            fee_component_id: component._id,
            fee_name: component.name,

            original_amount:
              index === 0 ? Number(plan.total_amount) : 0,

            concession_amount:
              index === 0 ? concessionAmount : 0,

            concession_id:
              index === 0 && concessionAmount > 0
                ? appliedConcession._id
                : null,

            concession_reason:
              index === 0 && concessionAmount > 0
                ? appliedConcession.name
                : null,

            amount_due: amount,
            amount_paid: 0,

            installment_number: index + 1,
            total_installments: plan.number_of_installments,

            due_date: dueDate,
            required_for_exam: component.required_for_exam,
            status: 'pending',
          });
        });
      }
    }

    // 14. Insert generated fee records.
    await StudentFee.insertMany(studentFeeRecords);

    // 15. Create stage history.
    await StudentStageHistory.create({
      student_id: student._id,
      from_stage: null,
      to_stage: 'admission',
      stage_status: 'pending',
      changed_by: staffUserId,
      changed_at: new Date(),
      remarks: 'Initial admission through enquiry conversion.',
    });

    // 16. Update original group leader.
    if (groupContext) {
      const leaderUpdate = await Student.updateOne(
        {
          _id: groupContext.leader._id,
          group_enquiry_ids: enquiry._id,
        },
        {
          $pull: {
            group_enquiry_ids: enquiry._id,
          },
          $addToSet: {
            group_student_ids: student._id,
          },
        }
      );

      if (!leaderUpdate.matchedCount) {
        throw createError(
          409,
          'The original group leader relationship could not be updated.'
        );
      }

      groupLeaderUpdated = true;
    }

    // 17. Link student to original enquiry.
    enquiry.converted_student_id = student._id;
    await enquiry.save();

  } catch (err) {
    // Restore the original group if conversion fails.
    if (groupLeaderUpdated && groupContext) {
      await Student.updateOne(
        { _id: groupContext.leader._id },
        {
          $set: {
            group_enquiry_ids:
              groupContext.originalGroupEnquiryIds,

            group_student_ids:
              groupContext.originalGroupStudentIds,
          },
        }
      ).catch(() => {});
    }

    // Rollback created records.
    if (student?._id) {
      await StudentFee.deleteMany({
        student_id: student._id,
      }).catch(() => {});

      await StudentStageHistory.deleteMany({
        student_id: student._id,
      }).catch(() => {});

      await Student.findByIdAndDelete(student._id).catch(() => {});
    }

    if (user?._id) {
      await User.findByIdAndDelete(user._id).catch(() => {});
    }

    throw err;
  }

  // 18. Return conversion result.
  return {
    enquiry: {
      id: enquiry._id,
      status: enquiry.status,
      converted_student_id: student._id,
    },

    student: {
      id: student._id,
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      course_id: student.course_id,
      batch_id: student.batch_id,

      payment_plan: student.payment_plan,
      chosen_installment_plan_id:
        student.chosen_installment_plan_id,
      chosen_installment_plan_name:
        student.chosen_installment_plan_name,

      lifecycle_stage: student.lifecycle_stage,
      concession_id: student.concession_id,
      group_leader_id: student.group_leader_id,
    },

    account: {
      email: syntheticEmail,
      phone: phone,
      temporary_password: temporaryPassword,
      must_change_password: true,
    },

    fees_generated: studentFeeRecords.length,
  };
};