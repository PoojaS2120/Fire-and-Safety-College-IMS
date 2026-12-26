
// const courseService = require('../services/courseService');
// const { 
//   createCourseSchema, 
//   updateCourseSchema,
//   createFeeComponentSchema, 
//   updateFeeComponentSchema,
//   createBatchSchema,
//   updateBatchSchema
// } = require('../validations/courseValidation');

// // ================= COURSES =================
// exports.createCourse = async (req, res, next) => {
//   try {
//     const { error } = createCourseSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const course = await courseService.createCourse(req.body, req.user.id);
//     res.status(201).json({ success: true, message: 'Course created', data: course });
//   } catch (err) { next(err); }
// };

// exports.getCourses = async (req, res, next) => {
//   try {
//     const result = await courseService.getCourses(req.query);
//     res.status(200).json({
//       success: true,
//       data: result.courses,
//       meta: result.meta,
//     });
//   } catch (err) { next(err); }
// };

// exports.updateCourse = async (req, res, next) => {
//   try {
//     const { error } = updateCourseSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const course = await courseService.updateCourse(req.params.courseId, req.body);
//     res.status(200).json({ success: true, message: 'Course updated successfully', data: course });
//   } catch (err) { next(err); }
// };

// exports.toggleCourseStatus = async (req, res, next) => {
//   try {
//     const result = await courseService.toggleCourseStatus(req.params.courseId);
//     res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
//   } catch (err) { next(err); }
// };

// // ================= FEE COMPONENTS =================
// exports.addFeeComponent = async (req, res, next) => {
//   try {
//     const { error } = createFeeComponentSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const fee = await courseService.addFeeComponent(req.params.courseId, req.body);
//     res.status(201).json({ success: true, message: 'Fee component added', data: fee });
//   } catch (err) { next(err); }
// };


// exports.getCourseFees = async (req, res, next) => {
//   try {
//     const fees = await courseService.getCourseFees(req.params.courseId);

//     const totalFee = fees
//       .filter((fee) => fee.status === "active")
//       .reduce(
//         (sum, fee) => sum + Number(fee.one_time_amount || 0),
//         0
//       );

//     res.status(200).json({
//       success: true,
//       totalFee,
//       data: fees,
//     });
//   } catch (err) {
//     next(err);
//   }
// };

// exports.updateFeeComponent = async (req, res, next) => {
//   try {
//     const { error } = updateFeeComponentSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const fee = await courseService.updateFeeComponent(req.params.feeId, req.body);
//     res.status(200).json({ success: true, message: 'Fee component updated successfully', data: fee });
//   } catch (err) { next(err); }
// };

// exports.toggleFeeStatus = async (req, res, next) => {
//   try {
//     const result = await courseService.toggleFeeStatus(req.params.feeId);
//     res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
//   } catch (err) { next(err); }
// };

// // ================= BATCHES =================
// exports.createBatch = async (req, res, next) => {
//   try {
//     const { error } = createBatchSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const batch = await courseService.createBatch(req.params.courseId, req.body);
//     res.status(201).json({ success: true, message: 'Batch created', data: batch });
//   } catch (err) { next(err); }
// };

// exports.getBatches = async (req, res, next) => {
//   try {
//     const includeClosed = req.query.includeClosed === 'true';
//     const batches = await courseService.getBatchesByCourse(req.params.courseId, includeClosed);
//     res.status(200).json({ success: true, data: batches });
//   } catch (err) { next(err); }
// };

// exports.updateBatch = async (req, res, next) => {
//   try {
//     const { error } = updateBatchSchema.validate(req.body);
//     if (error) return res.status(400).json({ success: false, message: error.details[0].message });

//     const batch = await courseService.updateBatch(req.params.batchId, req.body);
//     res.status(200).json({ success: true, message: 'Batch updated successfully', data: batch });
//   } catch (err) { next(err); }
// };

// exports.toggleBatchStatus = async (req, res, next) => {
//   try {
//     const result = await courseService.toggleBatchStatus(req.params.batchId);
//     res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
//   } catch (err) { next(err); }
// };

const courseService = require('../services/courseService');
const { 
  createCourseSchema, 
  updateCourseSchema,
  createFeeComponentSchema, 
  saveCoursePlansSchema,
  updateFeeComponentSchema,
  createBatchSchema,
  updateBatchSchema
} = require('../validations/courseValidation');

// ================= COURSES =================
exports.createCourse = async (req, res, next) => {
  try {
    const { error } = createCourseSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const course = await courseService.createCourse(req.body, req.user.id);
    res.status(201).json({ success: true, message: 'Course created', data: course });
  } catch (err) { next(err); }
};

exports.getCourses = async (req, res, next) => {
  try {
    const result = await courseService.getCourses(req.query);
    res.status(200).json({
      success: true,
      data: result.courses,
      meta: result.meta,
    });
  } catch (err) { next(err); }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const { error } = updateCourseSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const course = await courseService.updateCourse(req.params.courseId, req.body);
    res.status(200).json({ success: true, message: 'Course updated successfully', data: course });
  } catch (err) { next(err); }
};

exports.toggleCourseStatus = async (req, res, next) => {
  try {
    const result = await courseService.toggleCourseStatus(req.params.courseId);
    res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
  } catch (err) { next(err); }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const result = await courseService.deleteCourse(req.params.courseId);
    res.status(200).json({
      success: true,
      message: result.message,
      data: { courseId: result.courseId },
    });
  } catch (err) { next(err); }
};
// ================= COURSE (TOTAL FEE) INSTALLMENT PLANS =================
exports.getCoursePlans = async (req, res, next) => {
  try {
    const plans = await courseService.getCoursePlans(req.params.courseId);
    res.status(200).json({ success: true, data: plans });
  } catch (err) { next(err); }
};

exports.saveCoursePlans = async (req, res, next) => {
  try {
    const { error } = saveCoursePlansSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const plans = await courseService.saveCoursePlans(req.params.courseId, req.body.installment_plans);
    res.status(200).json({ success: true, message: 'Installment plans saved', data: plans });
  } catch (err) { next(err); }
};

// ================= FEE COMPONENTS =================
exports.addFeeComponent = async (req, res, next) => {
  try {
    const { error } = createFeeComponentSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const fee = await courseService.addFeeComponent(req.params.courseId, req.body);
    res.status(201).json({ success: true, message: 'Fee component added', data: fee });
  } catch (err) { next(err); }
};


exports.getCourseFees = async (req, res, next) => {
  try {
    const fees = await courseService.getCourseFees(req.params.courseId);

    const totalFee = fees
      .filter((fee) => fee.status === "active")
      .reduce(
        (sum, fee) => sum + Number(fee.one_time_amount || 0),
        0
      );

    res.status(200).json({
      success: true,
      totalFee,
      data: fees,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateFeeComponent = async (req, res, next) => {
  try {
    const { error } = updateFeeComponentSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const fee = await courseService.updateFeeComponent(req.params.feeId, req.body);
    res.status(200).json({ success: true, message: 'Fee component updated successfully', data: fee });
  } catch (err) { next(err); }
};

exports.toggleFeeStatus = async (req, res, next) => {
  try {
    const result = await courseService.toggleFeeStatus(req.params.feeId);
    res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
  } catch (err) { next(err); }
};

// ================= BATCHES =================
exports.createBatch = async (req, res, next) => {
  try {
    const { error } = createBatchSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const batch = await courseService.createBatch(req.params.courseId, req.body);
    res.status(201).json({ success: true, message: 'Batch created', data: batch });
  } catch (err) { next(err); }
};

exports.getBatches = async (req, res, next) => {
  try {
    const includeClosed = req.query.includeClosed === 'true';
    const batches = await courseService.getBatchesByCourse(req.params.courseId, includeClosed);
    res.status(200).json({ success: true, data: batches });
  } catch (err) { next(err); }
};

exports.updateBatch = async (req, res, next) => {
  try {
    const { error } = updateBatchSchema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const batch = await courseService.updateBatch(req.params.batchId, req.body);
    res.status(200).json({ success: true, message: 'Batch updated successfully', data: batch });
  } catch (err) { next(err); }
};

exports.toggleBatchStatus = async (req, res, next) => {
  try {
    const result = await courseService.toggleBatchStatus(req.params.batchId);
    res.status(200).json({ success: true, message: result.message, data: { status: result.status } });
  } catch (err) { next(err); }
};