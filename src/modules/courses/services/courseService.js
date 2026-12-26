
// const Course = require('../models/Course');
// const FeeComponent = require('../models/FeeComponent');
// const Batch = require('../models/Batch');

// // ================= COURSES =================
// exports.createCourse = async (courseData, adminId) => {
//   const existing = await Course.findOne({ name: courseData.name });
//   if (existing) throw { statusCode: 400, message: 'Course already exists' };

//   const course = await Course.create({ ...courseData, created_by: adminId });
//   return course;
// };

// exports.getCourses = async (query = {}) => {
//   const filter = {};
//   if (query.status) filter.status = query.status;

//   const searchTerm = query.q || query.search;
//   if (searchTerm) {
//     const escaped = String(searchTerm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//     filter.name = { $regex: escaped, $options: 'i' };
//   }

//   const page = Math.max(1, parseInt(query.page, 10) || 1);
//   const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
//   const skip = (page - 1) * limit;

//   const [courses, total] = await Promise.all([
//     Course.find(filter)
//       .populate('created_by', 'name')
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(limit)
//       .lean(),
//     Course.countDocuments(filter),
//   ]);

//   for (const course of courses) {
//     const fees = await FeeComponent.find({
//       course_id: course._id,
//       status: 'active',
//     }).lean();
//     course.total_fee = fees.reduce(
//       (sum, f) => sum + Number(f.one_time_amount || 0),
//       0
//     );
//     course.fee_count = fees.length;
//   }

//   return {
//     courses,
//     meta: {
//       page,
//       limit,
//       total,
//       totalPages: Math.max(1, Math.ceil(total / limit)),
//     },
//   };
// };

// exports.updateCourse = async (courseId, updateData) => {
//   if (updateData.name) {
//     const existing = await Course.findOne({
//       name: updateData.name,
//       _id: { $ne: courseId },
//     });
//     if (existing) throw { statusCode: 400, message: 'Another course with this name already exists' };
//   }

//   const course = await Course.findByIdAndUpdate(courseId, updateData, {
//     returnDocument: 'after',
//     runValidators: true,
//   });
//   if (!course) throw { statusCode: 404, message: 'Course not found' };
//   return course;
// };

// exports.toggleCourseStatus = async (courseId) => {
//   const course = await Course.findById(courseId);
//   if (!course) throw { statusCode: 404, message: 'Course not found' };

//   course.status = course.status === 'active' ? 'inactive' : 'active';
//   await course.save();
//   return { message: `Course status changed to ${course.status}`, status: course.status };
// };

// // ================= FEE COMPONENT VALIDATION =================
// const validateInstallmentPlans = (plans) => {
//   if (!plans || plans.length === 0) return;

//   for (let i = 0; i < plans.length; i++) {
//     const p = plans[i];

//     if (!p.plan_name || !p.plan_name.trim()) {
//       throw { statusCode: 400, message: `Plan ${i + 1}: plan name is required` };
//     }

//     const n = Number(p.number_of_installments);
//     if (!Number.isInteger(n) || n < 2 || n > 12) {
//       throw { statusCode: 400, message: `Plan ${i + 1}: number_of_installments must be 2-12` };
//     }

//     if (!Number.isFinite(Number(p.total_amount)) || Number(p.total_amount) <= 0) {
//       throw { statusCode: 400, message: `Plan ${i + 1}: total_amount must be > 0` };
//     }

//     if (
//       !Array.isArray(p.installment_amounts) ||
//       p.installment_amounts.length !== n
//     ) {
//       throw {
//         statusCode: 400,
//         message: `Plan ${i + 1}: ${n} installment amounts required`,
//       };
//     }

//     for (const a of p.installment_amounts) {
//       if (!Number.isFinite(Number(a)) || Number(a) < 0) {
//         throw { statusCode: 400, message: `Plan ${i + 1}: invalid installment amount` };
//       }
//     }

//     const sum = p.installment_amounts.reduce((s, a) => s + Number(a), 0);
//     if (Math.abs(sum - Number(p.total_amount)) > 0.01) {
//       throw {
//         statusCode: 400,
//         message: `Plan ${i + 1}: installment amounts sum (${sum}) must equal total_amount (${p.total_amount})`,
//       };
//     }
//   }
// };

// // ================= FEE COMPONENTS =================
// exports.addFeeComponent = async (courseId, feeData) => {
//   const course = await Course.findById(courseId);
//   if (!course) throw { statusCode: 404, message: 'Course not found' };

//   if (
//     !Number.isFinite(Number(feeData.one_time_amount)) ||
//     Number(feeData.one_time_amount) <= 0
//   ) {
//     throw { statusCode: 400, message: 'one_time_amount must be > 0' };
//   }

//   validateInstallmentPlans(feeData.installment_plans);

//   const fee = await FeeComponent.create({
//     ...feeData,
//     course_id: courseId,
//     // Ensure these are explicitly saved
//     fee_category_id: feeData.fee_category_id,
//     payment_rule: feeData.payment_rule || null,
//     is_eligibility_gate: feeData.is_eligibility_gate ?? null,
//   });
//   return fee;
// };

// exports.getCourseFees = async (courseId) => {
//   const course = await Course.findById(courseId);
//   if (!course) throw { statusCode: 404, message: 'Course not found' };

//   // ✅ Populate category so frontend can resolve inherited rules
//   return await FeeComponent.find({ course_id: courseId })
//     .populate('fee_category_id')
//     .sort({ createdAt: 1 });
// };

// exports.updateFeeComponent = async (feeId, updateData) => {
//   if (updateData.installment_plans !== undefined) {
//     validateInstallmentPlans(updateData.installment_plans);
//   }

//   const fee = await FeeComponent.findByIdAndUpdate(feeId, updateData, {
//     returnDocument: 'after',
//     runValidators: true,
//   });
//   if (!fee) throw { statusCode: 404, message: 'Fee component not found' };
//   return fee;
// };

// exports.toggleFeeStatus = async (feeId) => {
//   const fee = await FeeComponent.findById(feeId);
//   if (!fee) throw { statusCode: 404, message: 'Fee component not found' };

//   fee.status = fee.status === 'active' ? 'inactive' : 'active';
//   await fee.save();

//   return { message: `Fee component status changed to ${fee.status}`, status: fee.status };
// };

// // ================= BATCHES =================
// exports.createBatch = async (courseId, batchData) => {
//   const course = await Course.findById(courseId);
//   if (!course) throw { statusCode: 404, message: 'Course not found' };

//   const batch = await Batch.create({ ...batchData, course_id: courseId });
//   return batch;
// };

// exports.getBatchesByCourse = async (courseId, includeClosed = false) => {
//   const course = await Course.findById(courseId);
//   if (!course) throw { statusCode: 404, message: 'Course not found' };

//   const filter = { course_id: courseId };
//   if (!includeClosed) filter.status = 'active';
//   return await Batch.find(filter).sort({ start_date: -1 });
// };

// exports.updateBatch = async (batchId, updateData) => {
//   const batch = await Batch.findByIdAndUpdate(batchId, updateData, {
//     returnDocument: 'after',
//     runValidators: true,
//   });
//   if (!batch) throw { statusCode: 404, message: 'Batch not found' };
//   return batch;
// };

// exports.toggleBatchStatus = async (batchId) => {
//   const batch = await Batch.findById(batchId);
//   if (!batch) throw { statusCode: 404, message: 'Batch not found' };

//   batch.status = batch.status === 'active' ? 'closed' : 'active';
//   await batch.save();
//   return { message: `Batch status changed to ${batch.status}`, status: batch.status };
// };

const Course = require('../models/Course');
const FeeComponent = require('../models/FeeComponent');
const Batch = require('../models/Batch');

// ================= COURSES =================
exports.createCourse = async (courseData, adminId) => {
  const existing = await Course.findOne({ name: courseData.name });
  if (existing) throw { statusCode: 400, message: 'Course already exists' };

  const course = await Course.create({ ...courseData, created_by: adminId });
  return course;
};

exports.getCourses = async (query = {}) => {
  const filter = {};
  if (query.status) filter.status = query.status;

  const searchTerm = query.q || query.search;
  if (searchTerm) {
    const escaped = String(searchTerm).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: escaped, $options: 'i' };
  }

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate('created_by', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Course.countDocuments(filter),
  ]);

  for (const course of courses) {
    const fees = await FeeComponent.find({
      course_id: course._id,
      status: 'active',
    }).lean();
    course.total_fee = fees.reduce(
      (sum, f) => sum + Number(f.one_time_amount || 0),
      0
    );
    course.fee_count = fees.length;
  }

  return {
    courses,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

exports.updateCourse = async (courseId, updateData) => {
  if (updateData.name) {
    const existing = await Course.findOne({
      name: updateData.name,
      _id: { $ne: courseId },
    });
    if (existing) throw { statusCode: 400, message: 'Another course with this name already exists' };
  }

  const course = await Course.findByIdAndUpdate(courseId, updateData, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!course) throw { statusCode: 404, message: 'Course not found' };
  return course;
};

exports.toggleCourseStatus = async (courseId) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  course.status = course.status === 'active' ? 'inactive' : 'active';
  await course.save();
  return { message: `Course status changed to ${course.status}`, status: course.status };
};

exports.deleteCourse = async (courseId) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  await Course.deleteOne({ _id: courseId });

  // Cascade cleanup so no orphan rows remain
  await FeeComponent.deleteMany({ course_id: courseId });
  await Batch.deleteMany({ course_id: courseId });

  return { message: 'Course deleted permanently', courseId };
};
// ================= FEE COMPONENT VALIDATION =================
const validateInstallmentPlans = (plans) => {
  if (!plans || plans.length === 0) return;

  for (let i = 0; i < plans.length; i++) {
    const p = plans[i];

    if (!p.plan_name || !p.plan_name.trim()) {
      throw { statusCode: 400, message: `Plan ${i + 1}: plan name is required` };
    }

    const n = Number(p.number_of_installments);
    if (!Number.isInteger(n) || n < 2 || n > 12) {
      throw { statusCode: 400, message: `Plan ${i + 1}: number_of_installments must be 2-12` };
    }

    if (!Number.isFinite(Number(p.total_amount)) || Number(p.total_amount) <= 0) {
      throw { statusCode: 400, message: `Plan ${i + 1}: total_amount must be > 0` };
    }

    if (
      !Array.isArray(p.installment_amounts) ||
      p.installment_amounts.length !== n
    ) {
      throw {
        statusCode: 400,
        message: `Plan ${i + 1}: ${n} installment amounts required`,
      };
    }

    for (const a of p.installment_amounts) {
      if (!Number.isFinite(Number(a)) || Number(a) < 0) {
        throw { statusCode: 400, message: `Plan ${i + 1}: invalid installment amount` };
      }
    }

    const sum = p.installment_amounts.reduce((s, a) => s + Number(a), 0);
    if (Math.abs(sum - Number(p.total_amount)) > 0.01) {
      throw {
        statusCode: 400,
        message: `Plan ${i + 1}: installment amounts sum (${sum}) must equal total_amount (${p.total_amount})`,
      };
    }
  }
};

// ================= COURSE (TOTAL FEE) INSTALLMENT PLANS =================
exports.getCoursePlans = async (courseId) => {
  const course = await Course.findById(courseId).select('installment_plans');
  if (!course) throw { statusCode: 404, message: 'Course not found' };
  return course.installment_plans;
};

exports.saveCoursePlans = async (courseId, plans = []) => {
  validateInstallmentPlans(plans);

  const names = plans.map((p) => p.plan_name.trim().toLowerCase());
  if (new Set(names).size !== names.length) {
    throw { statusCode: 400, message: 'Plan names must be unique' };
  }

  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  // Plans keep their _id when sent back, so students who already chose a plan stay linked.
  course.installment_plans = plans;
  await course.save();
  return course.installment_plans;
};

// ================= FEE COMPONENTS =================
exports.addFeeComponent = async (courseId, feeData) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  if (
    !Number.isFinite(Number(feeData.one_time_amount)) ||
    Number(feeData.one_time_amount) <= 0
  ) {
    throw { statusCode: 400, message: 'one_time_amount must be > 0' };
  }

  validateInstallmentPlans(feeData.installment_plans);

  const fee = await FeeComponent.create({
    ...feeData,
    course_id: courseId,
    // Ensure these are explicitly saved
    fee_category_id: feeData.fee_category_id,
    payment_rule: feeData.payment_rule || null,
    is_eligibility_gate: feeData.is_eligibility_gate ?? null,
  });
  return fee;
};

exports.getCourseFees = async (courseId) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  // ✅ Populate category so frontend can resolve inherited rules
  return await FeeComponent.find({ course_id: courseId })
    .populate('fee_category_id')
    .sort({ createdAt: 1 });
};

exports.updateFeeComponent = async (feeId, updateData) => {
  if (updateData.installment_plans !== undefined) {
    validateInstallmentPlans(updateData.installment_plans);
  }

  const fee = await FeeComponent.findByIdAndUpdate(feeId, updateData, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!fee) throw { statusCode: 404, message: 'Fee component not found' };
  return fee;
};

exports.toggleFeeStatus = async (feeId) => {
  const fee = await FeeComponent.findById(feeId);
  if (!fee) throw { statusCode: 404, message: 'Fee component not found' };

  fee.status = fee.status === 'active' ? 'inactive' : 'active';
  await fee.save();

  return { message: `Fee component status changed to ${fee.status}`, status: fee.status };
};

// ================= BATCHES =================
exports.createBatch = async (courseId, batchData) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  const batch = await Batch.create({ ...batchData, course_id: courseId });
  return batch;
};

exports.getBatchesByCourse = async (courseId, includeClosed = false) => {
  const course = await Course.findById(courseId);
  if (!course) throw { statusCode: 404, message: 'Course not found' };

  const filter = { course_id: courseId };
  if (!includeClosed) filter.status = 'active';
  return await Batch.find(filter).sort({ start_date: -1 });
};

exports.updateBatch = async (batchId, updateData) => {
  const batch = await Batch.findByIdAndUpdate(batchId, updateData, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!batch) throw { statusCode: 404, message: 'Batch not found' };
  return batch;
};

exports.toggleBatchStatus = async (batchId) => {
  const batch = await Batch.findById(batchId);
  if (!batch) throw { statusCode: 404, message: 'Batch not found' };

  batch.status = batch.status === 'active' ? 'closed' : 'active';
  await batch.save();
  return { message: `Batch status changed to ${batch.status}`, status: batch.status };
};