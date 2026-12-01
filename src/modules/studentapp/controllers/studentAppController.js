
// const path = require('path');

// const studentAppService = require('../services/studentAppService');
// const libraryService = require('../../library/services/libraryService');

// // ==========================================
// // PROFILE
// // ==========================================

// // GET /student/profile
// exports.getProfile = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getProfile(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student profile fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // COURSE
// // ==========================================

// // GET /student/course
// exports.getCourse = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getCourse(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student course fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // SCHEDULE
// // ==========================================

// // GET /student/schedule
// exports.getSchedule = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getSchedule(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student timetable fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDY MATERIALS
// // ==========================================

// // GET /student/materials
// exports.getMaterials = async (req, res, next) => {
//   try {
//     const { rows, reason } = await studentAppService.getMaterials(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Study materials fetched successfully.',
//       count: rows.length,
//       data: rows,
//       meta: {
//         batch_assigned: reason !== 'BATCH_NOT_ASSIGNED',
//         reason
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/materials/:id
// exports.getMaterialById = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getMaterialById(
//       req.user.id,
//       req.params.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Study material details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================

// // GET /student/class-tests
// exports.getStudentClassTests = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentClassTests(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Class tests fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/class-tests/:id
// exports.getStudentClassTestById = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getStudentClassTestById(
//       req.user.id,
//       req.params.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Class test details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/class-tests/marks
// exports.getClassTestMarks = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getClassTestMarks(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student class test marks fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // DASHBOARD
// // ==========================================

// // GET /student/dashboard
// exports.getDashboard = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getDashboard(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student dashboard fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - LIBRARY
// // ==========================================

// // GET /student/library/categories
// exports.getLibraryCategories = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getLibraryCategories();

//     return res.status(200).json({
//       success: true,
//       message: 'Library categories fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/library/books
// exports.getLibraryBooks = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getLibraryBooks(req.query);

//     return res.status(200).json({
//       success: true,
//       message: 'Available books fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/library/books/:id
// exports.getLibraryBook = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getLibraryBook(req.params.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Book details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - LIBRARY ISSUE HISTORY
// // ==========================================

// // GET /student/library/issues
// exports.getStudentLibraryIssues = async (req, res, next) => {
//   try {
//     const data = await libraryService.getStudentHistoryForUser(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student library issue history fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - NOTICES
// // ==========================================

// // GET /student/notices
// exports.getStudentNotices = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentNotices(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student notices fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/notices/batch
// exports.getStudentBatchNotices = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentBatchNotices(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Batch notices fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/notices/course
// exports.getStudentCourseNotices = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentCourseNotices(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Course notices fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/notices/:id/download
// // Securely download a published notice PDF.
// exports.downloadStudentNotice = async (req, res, next) => {
//   try {
//     const { upload, filePath } =
//       await studentAppService.getStudentNoticeDownload(
//         req.user.id,
//         req.params.id
//       );

//     const fileName = path.basename(
//       upload.originalName || 'notice.pdf'
//     );

//     res.setHeader('X-Content-Type-Options', 'nosniff');
//     res.setHeader('Content-Type', 'application/pdf');

//     return res.download(filePath, fileName, (error) => {
//       if (error) {
//         if (!res.headersSent) {
//           next(error);
//         } else {
//           next(error);
//         }
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - EXAM RESULTS
// // ==========================================

// // GET /student/results
// exports.getStudentExamResults = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getStudentExamResults(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Exam results fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT DOCUMENTS
// // ==========================================

// // GET /student/documents
// exports.getStudentDocuments = async (req, res, next) => {
//   try {
//     const docs = await studentAppService.getStudentDocuments(
//       req.user.id
//     );

//     // Add a ready-to-use download path for the mobile app.
//     const data = docs.map((doc) => {
//       const plain = doc.toObject ? doc.toObject() : doc;
//       return {
//         ...plain,
//         download_url: `${req.baseUrl}/documents/${plain._id}/download`
//       };
//     });

//     return res.status(200).json({
//       success: true,
//       message: 'Student documents fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/documents/:id/download
// exports.downloadStudentDocument = async (req, res, next) => {
//   try {
//     const { upload, filePath } =
//       await studentAppService.getStudentDocumentDownload(
//         req.user.id,
//         req.params.id
//       );

//     res.setHeader('X-Content-Type-Options', 'nosniff');

//     return res.download(
//       filePath,
//       path.basename(upload.originalName || 'document'),
//       (error) => {
//         if (error && !res.headersSent) {
//           next(error);
//         }
//       }
//     );
//   } catch (error) {
//     next(error);
//   }
// };
// const path = require('path');

// const studentAppService = require('../services/studentAppService');
// const libraryService = require('../../library/services/libraryService');

// // ==========================================
// // PROFILE
// // ==========================================

// // GET /student/profile
// exports.getProfile = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getProfile(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student profile fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // COURSE
// // ==========================================

// // GET /student/course
// exports.getCourse = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getCourse(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student course fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // SCHEDULE
// // ==========================================

// // GET /student/schedule
// exports.getSchedule = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getSchedule(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student timetable fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDY MATERIALS
// // ==========================================

// // GET /student/materials
// exports.getMaterials = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getMaterials(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Study materials fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/materials/:id
// exports.getMaterialById = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getMaterialById(
//       req.user.id,
//       req.params.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Study material details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - CLASS TESTS
// // ==========================================

// // GET /student/class-tests
// exports.getStudentClassTests = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentClassTests(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Class tests fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/class-tests/:id
// exports.getStudentClassTestById = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getStudentClassTestById(
//       req.user.id,
//       req.params.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Class test details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/class-tests/marks
// exports.getClassTestMarks = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getClassTestMarks(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student class test marks fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // DASHBOARD
// // ==========================================

// // GET /student/dashboard
// exports.getDashboard = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getDashboard(req.user.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Student dashboard fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - LIBRARY
// // ==========================================

// // GET /student/library/categories
// exports.getLibraryCategories = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getLibraryCategories();

//     return res.status(200).json({
//       success: true,
//       message: 'Library categories fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/library/books
// exports.getLibraryBooks = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getLibraryBooks(req.query);

//     return res.status(200).json({
//       success: true,
//       message: 'Available books fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/library/books/:id
// exports.getLibraryBook = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getLibraryBook(req.params.id);

//     return res.status(200).json({
//       success: true,
//       message: 'Book details fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - LIBRARY ISSUE HISTORY
// // ==========================================

// // GET /student/library/issues
// exports.getStudentLibraryIssues = async (req, res, next) => {
//   try {
//     const data = await libraryService.getStudentHistoryForUser(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student library issue history fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - NOTICES
// // ==========================================

// // GET /student/notices
// exports.getStudentNotices = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentNotices(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student notices fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/notices/batch
// exports.getStudentBatchNotices = async (req, res, next) => {
//   try {
//     const result = await studentAppService.getStudentBatchNotices(
//       req.user.id,
//       req.query
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Batch notices fetched successfully.',
//       data: result.rows,
//       meta: {
//         page: result.page,
//         limit: result.limit,
//         total: result.total,
//         totalPages: Math.ceil(result.total / result.limit)
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // GET /student/notices/:id/download
// // Securely download a published notice PDF.
// exports.downloadStudentNotice = async (req, res, next) => {
//   try {
//     const { upload, filePath } =
//       await studentAppService.getStudentNoticeDownload(
//         req.user.id,
//         req.params.id
//       );

//     const fileName = path.basename(
//       upload.originalName || 'notice.pdf'
//     );

//     res.setHeader('X-Content-Type-Options', 'nosniff');
//     res.setHeader('Content-Type', 'application/pdf');

//     return res.download(filePath, fileName, (error) => {
//       if (error) {
//         if (!res.headersSent) {
//           next(error);
//         } else {
//           next(error);
//         }
//       }
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT APK - EXAM RESULTS
// // ==========================================

// // GET /student/results
// exports.getStudentExamResults = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getStudentExamResults(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Exam results fetched successfully.',
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };

// // ==========================================
// // STUDENT DOCUMENTS
// // ==========================================

// // GET /student/documents
// exports.getStudentDocuments = async (req, res, next) => {
//   try {
//     const data = await studentAppService.getStudentDocuments(
//       req.user.id
//     );

//     return res.status(200).json({
//       success: true,
//       message: 'Student documents fetched successfully.',
//       count: data.length,
//       data
//     });
//   } catch (error) {
//     next(error);
//   }
// };


const path = require('path');

const studentAppService = require('../services/studentAppService');
const libraryService = require('../../library/services/libraryService');

// ==========================================
// PROFILE
// ==========================================

// GET /student/profile
exports.getProfile = async (req, res, next) => {
  try {
    const data = await studentAppService.getProfile(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Student profile fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// COURSE
// ==========================================

// GET /student/course
exports.getCourse = async (req, res, next) => {
  try {
    const data = await studentAppService.getCourse(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Student course fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// SCHEDULE
// ==========================================

// GET /student/schedule
exports.getSchedule = async (req, res, next) => {
  try {
    const data = await studentAppService.getSchedule(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Student timetable fetched successfully.',
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDY MATERIALS
// ==========================================

// GET /student/materials
exports.getMaterials = async (req, res, next) => {
  try {
    const data = await studentAppService.getMaterials(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Study materials fetched successfully.',
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/materials/:id
exports.getMaterialById = async (req, res, next) => {
  try {
    const data = await studentAppService.getMaterialById(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: 'Study material details fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT APK - CLASS TESTS
// ==========================================

// GET /student/class-tests
exports.getStudentClassTests = async (req, res, next) => {
  try {
    const result = await studentAppService.getStudentClassTests(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Class tests fetched successfully.',
      data: result.rows,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/class-tests/:id
exports.getStudentClassTestById = async (req, res, next) => {
  try {
    const data = await studentAppService.getStudentClassTestById(
      req.user.id,
      req.params.id
    );

    return res.status(200).json({
      success: true,
      message: 'Class test details fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/class-tests/marks
exports.getClassTestMarks = async (req, res, next) => {
  try {
    const data = await studentAppService.getClassTestMarks(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Student class test marks fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DASHBOARD
// ==========================================

// GET /student/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const data = await studentAppService.getDashboard(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Student dashboard fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT APK - LIBRARY
// ==========================================

// GET /student/library/categories
exports.getLibraryCategories = async (req, res, next) => {
  try {
    const data = await studentAppService.getLibraryCategories();

    return res.status(200).json({
      success: true,
      message: 'Library categories fetched successfully.',
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/library/books
exports.getLibraryBooks = async (req, res, next) => {
  try {
    const result = await studentAppService.getLibraryBooks(req.query);

    return res.status(200).json({
      success: true,
      message: 'Available books fetched successfully.',
      data: result.rows,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/library/books/:id
exports.getLibraryBook = async (req, res, next) => {
  try {
    const data = await studentAppService.getLibraryBook(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Book details fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT APK - LIBRARY ISSUE HISTORY
// ==========================================

// GET /student/library/issues
exports.getStudentLibraryIssues = async (req, res, next) => {
  try {
    const data = await libraryService.getStudentHistoryForUser(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Student library issue history fetched successfully.',
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT APK - NOTICES
// ==========================================

// GET /student/notices
exports.getStudentNotices = async (req, res, next) => {
  try {
    const result = await studentAppService.getStudentNotices(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Student notices fetched successfully.',
      data: result.rows,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/notices/batch
exports.getStudentBatchNotices = async (req, res, next) => {
  try {
    const result = await studentAppService.getStudentBatchNotices(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Batch notices fetched successfully.',
      data: result.rows,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/notices/course
exports.getStudentCourseNotices = async (req, res, next) => {
  try {
    const result = await studentAppService.getStudentCourseNotices(
      req.user.id,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: 'Course notices fetched successfully.',
      data: result.rows,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / result.limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/notices/:id/download
// Securely download a published notice PDF.
exports.downloadStudentNotice = async (req, res, next) => {
  try {
    const { upload, filePath } =
      await studentAppService.getStudentNoticeDownload(
        req.user.id,
        req.params.id
      );

    const fileName = path.basename(
      upload.originalName || 'notice.pdf'
    );

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/pdf');

    return res.download(filePath, fileName, (error) => {
      if (error) {
        if (!res.headersSent) {
          next(error);
        } else {
          next(error);
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT APK - EXAM RESULTS
// ==========================================

// GET /student/results
exports.getStudentExamResults = async (req, res, next) => {
  try {
    const data = await studentAppService.getStudentExamResults(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: 'Exam results fetched successfully.',
      data
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// STUDENT DOCUMENTS
// ==========================================

// GET /student/documents
exports.getStudentDocuments = async (req, res, next) => {
  try {
    const docs = await studentAppService.getStudentDocuments(
      req.user.id
    );

    // Add a ready-to-use download path for the mobile app.
    const data = docs.map((doc) => {
      const plain = doc.toObject ? doc.toObject() : doc;
      const path_ = `${req.baseUrl}/documents/${plain._id}`;
      const origin = `${req.protocol}://${req.get('host')}`;
      return {
        ...plain,
        // Relative (kept as before) ...
        download_url: `${path_}/download`,
        view_url: `${path_}/view`,
        // ... and absolute, for apps that must not prepend their own base URL.
        download_url_absolute: `${origin}${path_}/download`,
        view_url_absolute: `${origin}${path_}/view`
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Student documents fetched successfully.',
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

// Shared sender for the student's own document.
//   inline = true  -> opens in the app / browser viewer (view)
//   inline = false -> saves as a file (download)
const sendStudentDocument = (inline) => async (req, res, next) => {
  try {
    const { upload, filePath } =
      await studentAppService.getStudentDocumentDownload(
        req.user.id,
        req.params.id
      );

    const fileName = path.basename(upload.originalName || 'document');

    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (!inline) {
      return res.download(filePath, fileName, (error) => {
        if (error && !res.headersSent) next(error);
      });
    }

    res.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`
    );
    res.type(upload.mimeType || 'application/octet-stream');

    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) next(error);
    });
  } catch (error) {
    next(error);
  }
};

// GET /student/documents/:id/download  (also /file)
exports.downloadStudentDocument = sendStudentDocument(false);

// GET /student/documents/:id/view  (also /documents/:id)
exports.viewStudentDocument = sendStudentDocument(true);