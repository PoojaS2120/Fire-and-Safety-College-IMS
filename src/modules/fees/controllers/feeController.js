
// const mongoose = require('mongoose');
// const Student = require('../../students/models/Student');
// const feeService = require('../services/feeService');
// const Payment = require('../models/Payment');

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

//      const receipt = await feeService.getReceiptData(paymentId);

//     // Student app: only amount, date and balance
//     const data = req.user.role === 'student'
//       ? {
//           payment_id: receipt.payment_id,
//           amount: receipt.amount,
//           payment_date: receipt.payment_date,
//           balance_after: receipt.balance_after,
//         }
//       : receipt;

//     return res.status(200).json({
//       success: true,
//       message: 'Payment receipt fetched successfully',
//       data,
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
//       const student = await Student.findOne({
//         user_id: req.user.id,
//       });

//       if (!student) {
//         return res.status(404).json({
//           success: false,
//           message: 'Student profile not found',
//         });
//       }

//       const payment = await Payment.findById(req.params.paymentId);

//       if (!payment) {
//         return res.status(404).json({
//           success: false,
//           message: 'Payment not found',
//         });
//       }

//       if (payment.student_id.toString() !== student._id.toString()) {
//         return res.status(403).json({
//           success: false,
//           message: 'You are not authorized to access this receipt',
//         });
//       }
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

//     const result = await feeService.cancelPayment(
//       req.params.paymentId,
//       reason,
//       req.user.id,
//       req.ip
//     );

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
//     }).sort({
//       createdAt: -1,
//     });

//     return res.status(200).json({
//       success: true,
//       data: payments,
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
const Payment = require('../models/Payment');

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
    const receipt = await feeService.getReceiptData(paymentId);

    // Student app: only amount, date and balance
    const data = req.user.role === 'student'
      ? {
          payment_id: receipt.payment_id,
          amount: receipt.amount,
          payment_date: receipt.payment_date,
          balance_after: receipt.balance_after,
        }
      : receipt;

    return res.status(200).json({
      success: true,
      message: 'Payment receipt fetched successfully',
      data,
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
      const student = await Student.findOne({
        user_id: req.user.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student profile not found',
        });
      }

      const payment = await Payment.findById(req.params.paymentId);

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      if (payment.student_id.toString() !== student._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this receipt',
        });
      }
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

    const result = await feeService.cancelPayment(
      req.params.paymentId,
      reason,
      req.user.id,
      req.ip
    );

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
    }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      data: payments,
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
