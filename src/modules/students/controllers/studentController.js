// const studentService = require('../services/studentService');

// const {
//   createStudentSchema,
//   updateStudentSchema,
//   updateStudentStatusSchema,
//   updateStudentStageSchema,
//   listStudentsSchema,
//   assignCourseSchema,
//   directAdmissionSchema,
// } = require('../validations/studentValidation');

// function validate(schema, data, res) {
//   const { error, value } = schema.validate(data, {
//     abortEarly: true,
//     stripUnknown: true,
//     convert: true,
//   });
//   if (error) {
//     res.status(400).json({ success: false, message: error.details[0].message });
//     return null;
//   }
//   return value;
// }

// // ================= CREATE =================
// exports.createStudent = async (req, res, next) => {
//   try {
//     const data = validate(createStudentSchema, req.body, res);
//     if (!data) return;
//    const student = await studentService.createStudent(data, req.user.id, req.ip);
//     res.status(201).json({ 
//       success: true, 
//       message: 'Student created successfully.', 
//       data: student 
//     });
//   } catch (error) { next(error); }
// };

// // ================= LIST =================
// exports.getStudents = async (req, res, next) => {
//   try {
//     const query = validate(listStudentsSchema, req.query, res);
//     if (!query) return;
//     const result = await studentService.getStudents(query, req.user);
//     res.status(200).json({ 
//       success: true, 
//       data: result.students, 
//       meta: result.meta 
//     });
//   } catch (error) { next(error); }
// };

// // ================= GET BY ID =================
// exports.getStudentById = async (req, res, next) => {
//   try {
//     const student = await studentService.getStudentById(req.params.id);
//     res.status(200).json({ success: true, data: student });
//   } catch (error) { next(error); }
// };

// // ================= SUMMARY =================
// exports.getStudentSummary = async (req, res, next) => {
//   try {
//     const summary = await studentService.getStudentSummary(req.params.id);
//     res.status(200).json({ success: true, data: summary });
//   } catch (error) { next(error); }
// };

// // ================= UPDATE =================
// exports.updateStudent = async (req, res, next) => {
//   try {
//     const data = validate(updateStudentSchema, req.body, res);
//     if (!data) return;
//     const student = await studentService.updateStudent(req.params.id, data, req.user.id, req.ip);
//     res.status(200).json({ 
//       success: true, 
//       message: 'Student updated successfully.', 
//       data: student 
//     });
//   } catch (error) { next(error); }
// };

// // ================= ASSIGN COURSE & BATCH =================
// exports.assignCourseAndBatch = async (req, res, next) => {
//   try {
//     const data = validate(assignCourseSchema, req.body, res);
//     if (!data) return;
//     const student = await studentService.assignCourseAndBatch(
//       req.params.id, data.course_id, data.batch_id, req.user.id, req.ip // ← adminId + ip
//     );
//     res.status(200).json({ 
//       success: true, 
//       message: 'Course and batch assigned successfully.', 
//       data: student 
//     });
//   } catch (error) { next(error); }
// };

// // ================= UPDATE STATUS (Simplified) =================
// exports.updateStudentStatus = async (req, res, next) => {
//   try {
//     const data = validate(updateStudentStatusSchema, req.body, res);
//     if (!data) return;

//     const student = await studentService.updateStudentStatus(
//       req.params.id,
//       data.status,
//       req.user.id, // ← adminId
//       req.ip 
//     );

//     return res.status(200).json({
//       success: true,
//       message: `Student status updated to ${data.status}.`,
//       data: student,
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ================= UPDATE STAGE =================
// exports.updateStudentStage = async (req, res, next) => {
//   try {
//     const data = validate(updateStudentStageSchema, req.body, res);
//     if (!data) return;
// const student = await studentService.updateStudentStage(req.params.id, data, req.user.id, req.ip);
//     res.status(200).json({ 
//       success: true, 
//       message: 'Student lifecycle stage updated successfully.', 
//       data: student 
//     });
//   } catch (error) { next(error); }
// };

// // ================= STAGE HISTORY =================
// exports.getStudentStageHistory = async (req, res, next) => {
//   try {
//     const history = await studentService.getStudentStageHistory(req.params.id);
//     res.status(200).json({ success: true, data: history });
//   } catch (error) { next(error); }
// };

// exports.createDirectAdmission = async (req, res, next) => {
//   try {
//     const data = validate(directAdmissionSchema, req.body, res);
//     if (!data) return;

//     const result = await studentService.createDirectAdmission(
//       data,
//       req.user.id,
//       req.ip 
//     );

//     return res.status(201).json({
//       success: true,
//       message: 'Direct admission created successfully.',
//       data: result,
//     });
//   } catch (error) {
//     next(error);
//   }
// };



const fs = require('fs/promises');
const path = require('path');

const Student = require('../models/Student');
const studentService = require('../services/studentService');

const { uploadDir } = require('../../uploads/middleware/uploadMiddleware');

const {
  processAdmissionImage,
} = require('../../enquiries/controllers/enquiryController');

const {
  createStudentSchema,
  updateStudentSchema,
  updateStudentStatusSchema,
  updateStudentStageSchema,
  listStudentsSchema,
  assignCourseSchema,
  directAdmissionSchema,
  updateAdmissionFormSchema,
} = require('../validations/studentValidation');

// ================= VALIDATION =================
function validate(schema, data, res) {
  const { error, value } = schema.validate(data, {
    abortEarly: true,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    res.status(400).json({
      success: false,
      message: error.details[0].message,
    });
    return null;
  }

  return value;
}

// ================= DEEP MERGE =================
function deepMerge(target, source) {
  const result = { ...(target || {}) };

  for (const [key, value] of Object.entries(source || {})) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    ) {
      result[key] = deepMerge(
        result[key] &&
          typeof result[key] === 'object' &&
          !Array.isArray(result[key])
          ? result[key]
          : {},
        value
      );
    } else {
      result[key] = value;
    }
  }

  return result;
}

// ================= CLEANUP TEMPORARY FILES =================
async function cleanupUploadedFiles(files) {
  if (!files) return;

  for (const list of Object.values(files)) {
    for (const file of list || []) {
      if (file?.path) {
        await fs.unlink(file.path).catch(() => {});
      }
    }
  }
}

// ================= CLEANUP PROCESSED IMAGES =================
async function cleanupProcessedImages(images) {
  await Promise.all(
    Object.values(images || {}).map((image) => {
      if (!image?.file_path) return Promise.resolve();

      return fs
        .unlink(path.join(uploadDir, image.file_path))
        .catch(() => {});
    })
  );
}

// ================= CREATE STUDENT =================
exports.createStudent = async (req, res, next) => {
  try {
    const data = validate(createStudentSchema, req.body, res);
    if (!data) return;

    const student = await studentService.createStudent(
      data,
      req.user.id,
      req.ip
    );

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= LIST STUDENTS =================
exports.getStudents = async (req, res, next) => {
  try {
    const query = validate(listStudentsSchema, req.query, res);
    if (!query) return;

    const result = await studentService.getStudents(query, req.user);

    return res.status(200).json({
      success: true,
      data: result.students,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
};

// ================= GET STUDENT BY ID =================
exports.getStudentById = async (req, res, next) => {
  try {
    const student = await studentService.getStudentById(req.params.id);

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= STUDENT SUMMARY =================
exports.getStudentSummary = async (req, res, next) => {
  try {
    const summary = await studentService.getStudentSummary(req.params.id);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

// ================= UPDATE STUDENT =================
exports.updateStudent = async (req, res, next) => {
  try {
    const data = validate(updateStudentSchema, req.body, res);
    if (!data) return;

    const student = await studentService.updateStudent(
      req.params.id,
      data,
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= UPDATE ADMISSION FORM =================
exports.updateAdmissionForm = async (req, res, next) => {
  const processed = {};

  try {
    let body = req.body || {};

    // Parse multipart/form-data
    if (req.is('multipart/form-data')) {
      if (typeof req.body?.data !== 'string') {
        await cleanupUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: 'Send JSON in the "data" field.',
        });
      }

      try {
        body = JSON.parse(req.body.data);
      } catch (error) {
        await cleanupUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: 'Invalid JSON in the "data" field.',
        });
      }
    }

    // Support flat and nested frontend payloads
    if (
      body &&
      typeof body === 'object' &&
      !Array.isArray(body) &&
      body.student === undefined &&
      body.admission_form === undefined
    ) {
      body = {
        admission_form: body,
      };
    }

    // Check uploaded images
    const files = req.files || {};

    const hasUploadedImages = Object.values(files).some(
      (list) => Array.isArray(list) && list.length > 0
    );

    // Check whether admission form details were provided
    const hasAdmissionDetails =
      body?.admission_form &&
      typeof body.admission_form === 'object' &&
      !Array.isArray(body.admission_form) &&
      Object.keys(body.admission_form).length > 0;

    let data;

    // IMPORTANT:
    // Allow photo/signature-only updates without admission form details.
    if (hasUploadedImages && !hasAdmissionDetails) {
      data = {
        student: body.student || {},
        admission_form: {},
      };
    } else {
      data = validate(updateAdmissionFormSchema, body, res);

      if (!data) {
        await cleanupUploadedFiles(req.files);
        return;
      }
    }

    // Find existing student
    const student = await Student.findById(req.params.id).select(
      '+admission_form.aadhaar_number'
    );

    if (!student) {
      await cleanupUploadedFiles(req.files);

      return res.status(404).json({
        success: false,
        message: 'Student not found.',
      });
    }

    // Update student details if provided
    if (
      data.student &&
      Object.keys(data.student).length > 0
    ) {
      student.set(data.student);
    }

    // Get existing admission form
    const existingAdmissionForm = student.admission_form
      ? (
          typeof student.admission_form.toObject === 'function'
            ? student.admission_form.toObject()
            : student.admission_form
        )
      : {};

    // Preserve existing nested values
    const updatedAdmissionForm = deepMerge(
      existingAdmissionForm,
      data.admission_form || {}
    );

    // Process newly uploaded images
    for (const field of [
      'student_photo',
      'student_signature',
      'parent_signature',
    ]) {
      const uploadedFile = files[field]?.[0];

      if (uploadedFile) {
        processed[field] = await processAdmissionImage(
          uploadedFile,
          field
        );

        updatedAdmissionForm.images =
          updatedAdmissionForm.images || {};

        // Replace only the newly uploaded image
        updatedAdmissionForm.images[field] = processed[field];
      }
    }

    // Save admission form without deleting existing details/images
    student.admission_form = updatedAdmissionForm;
    student.markModified('admission_form');

    await student.save();

    // Remove temporary uploaded files
    await cleanupUploadedFiles(req.files);

    return res.status(200).json({
      success: true,
      message: 'Admission form updated successfully.',
      data: student,
    });
  } catch (error) {
    await cleanupUploadedFiles(req.files);
    await cleanupProcessedImages(processed);

    console.error('Update admission form error:', error);

    next(error);
  }
};

// ================= ASSIGN COURSE & BATCH =================
exports.assignCourseAndBatch = async (req, res, next) => {
  try {
    const data = validate(assignCourseSchema, req.body, res);
    if (!data) return;

    const student = await studentService.assignCourseAndBatch(
      req.params.id,
      data.course_id,
      data.batch_id,
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: 'Course and batch assigned successfully.',
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= UPDATE STATUS =================
exports.updateStudentStatus = async (req, res, next) => {
  try {
    const data = validate(updateStudentStatusSchema, req.body, res);
    if (!data) return;

    const student = await studentService.updateStudentStatus(
      req.params.id,
      data.status,
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: `Student status updated to ${data.status}.`,
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= UPDATE STAGE =================
exports.updateStudentStage = async (req, res, next) => {
  try {
    const data = validate(updateStudentStageSchema, req.body, res);
    if (!data) return;

    const student = await studentService.updateStudentStage(
      req.params.id,
      data,
      req.user.id,
      req.ip
    );

    return res.status(200).json({
      success: true,
      message: 'Student lifecycle stage updated successfully.',
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// ================= STAGE HISTORY =================
exports.getStudentStageHistory = async (req, res, next) => {
  try {
    const history = await studentService.getStudentStageHistory(
      req.params.id
    );

    return res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

// ================= DIRECT ADMISSION =================
exports.createDirectAdmission = async (req, res, next) => {
  const processed = {};

  try {
    let body = req.body || {};

    // Parse multipart/form-data
    if (req.is('multipart/form-data')) {
      if (typeof req.body?.data !== 'string') {
        await cleanupUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: 'Send JSON in "data" field.',
        });
      }

      try {
        body = JSON.parse(req.body.data);
      } catch (error) {
        await cleanupUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: 'Invalid JSON in "data" field.',
        });
      }
    }

    const data = validate(directAdmissionSchema, body, res);

    if (!data) {
      await cleanupUploadedFiles(req.files);
      return;
    }

    const files = req.files || {};

    for (const field of [
      'student_photo',
      'student_signature',
      'parent_signature',
    ]) {
      if (files[field]?.[0]) {
        processed[field] = await processAdmissionImage(
          files[field][0],
          field
        );
      }
    }

    const result = await studentService.createDirectAdmission(
      data,
      req.user.id,
      req.ip
    );

    if (Object.keys(processed).length && result?.student?.id) {
      const set = {};

      Object.entries(processed).forEach(([field, image]) => {
        set[`admission_form.images.${field}`] = image;
      });

      await Student.updateOne(
        { _id: result.student.id },
        { $set: set }
      );
    }

    await cleanupUploadedFiles(req.files);

    return res.status(201).json({
      success: true,
      message: 'Direct admission created successfully.',
      data: result,
    });
  } catch (error) {
    await cleanupUploadedFiles(req.files);
    await cleanupProcessedImages(processed);

    next(error);
  }
};
