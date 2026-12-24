// const XLSX = require('xlsx');
// const mongoose = require('mongoose');
// const Student = require('../../students/models/Student');
// const StudentFee = require('../../fees/models/StudentFee');

// const IST_MS = 5.5 * 60 * 60 * 1000;

// const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });

// // YYYY-MM-DD in Indian time
// const toISTDate = (date) =>
//   date ? new Date(new Date(date).getTime() + IST_MS).toISOString().slice(0, 10) : '';

// const parseDay = (value, name) => {
//   const date = new Date(`${value}T00:00:00.000+05:30`);
//   if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || toISTDate(date) !== value) {
//     throw badRequest(`Invalid ${name}. Use YYYY-MM-DD`);
//   }
//   return date;
// };

// const endOfDay = (value, name) => new Date(parseDay(value, name).getTime() + 86400000 - 1);

// // Priority: date > month > year > fromDate/toDate
// const buildDueDateFilter = ({ date, month, year, fromDate, toDate }) => {
//   let from = fromDate;
//   let to = toDate;

//   if (date) {
//     from = to = date;
//   } else if (month) {
//     if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw badRequest('Invalid month. Use YYYY-MM');
//     const [y, m] = month.split('-').map(Number);
//     from = `${month}-01`;
//     to = `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}`;
//   } else if (year) {
//     if (!/^\d{4}$/.test(year)) throw badRequest('Invalid year. Use YYYY');
//     from = `${year}-01-01`;
//     to = `${year}-12-31`;
//   }

//   const range = {};
//   if (from) range.$gte = parseDay(from, 'fromDate');
//   if (to) range.$lte = endOfDay(to, 'toDate');
//   if (range.$gte > range.$lte) throw badRequest('fromDate cannot be after toDate');

//   return Object.keys(range).length ? { due_date: range } : {};
// };

// // One row per pending fee / installment
// const getPendingRows = async (query = {}) => {
//   const { status, courseId, batchId, groupBy } = query;

//   if (status && !['pending', 'partial'].includes(status)) {
//     throw badRequest('Invalid status. Allowed values: pending, partial');
//   }
//   if (groupBy && !['month', 'year'].includes(groupBy)) {
//     throw badRequest('Invalid groupBy. Allowed values: month, year');
//   }
//   for (const [name, value] of Object.entries({ courseId, batchId })) {
//     if (value && !mongoose.Types.ObjectId.isValid(value)) throw badRequest(`Invalid ${name}`);
//   }

//   const filter = {
//     status: status || { $in: ['pending', 'partial'] },
//     ...buildDueDateFilter(query),
//   };
//   if (courseId) filter.course_id = courseId;
//   if (batchId) {
//     filter.student_id = { $in: await Student.find({ batch_id: batchId }).distinct('_id') };
//   }

//   const fees = await StudentFee.find(filter)
//     .populate('student_id', 'student_id full_name phone email')
//     .populate('course_id', 'name')
//     .sort({ due_date: 1 })
//     .lean();

//   const today = toISTDate(new Date());

//   return fees
//     .filter((fee) => fee.student_id)
//     .map((fee) => {
//       const due = Number(fee.amount_due) || 0;
//       const paid = Number(fee.amount_paid) || 0;
//       const dueDate = toISTDate(fee.due_date);
//       return {
//         id: String(fee.student_id._id),
//         StudentID: fee.student_id.student_id || '',
//         Name: fee.student_id.full_name || '',
//         Phone: fee.student_id.phone || '',
//         Email: fee.student_id.email || '',
//         Course: fee.course_id?.name || 'N/A',
//         FeeName: fee.fee_name || 'N/A',
//         DueDate: dueDate,
//         DueAmount: due,
//         PaidAmount: paid,
//         Balance: Math.round((due - paid) * 100) / 100,
//         Status: (fee.status || '').toUpperCase(),
//         RequiredForExam: fee.required_for_exam ? 'YES' : 'NO',
//         overdue: Boolean(dueDate) && dueDate < today,
//       };
//     })
//     .filter((row) => row.Balance > 0);
// };

// const sum = (a, b) => Math.round((a + b) * 100) / 100;

// const summarize = (rows, groupBy) => {
//   const groups = new Map();
//   for (const row of rows) {
//     const period = row.DueDate.slice(0, groupBy === 'year' ? 4 : 7) || 'No due date';
//     const group = groups.get(period) || { period, ids: new Set(), pendingAmount: 0 };
//     group.ids.add(row.id);
//     group.pendingAmount = sum(group.pendingAmount, row.Balance);
//     groups.set(period, group);
//   }
//   return [...groups.values()].map(({ ids, ...group }) => ({ ...group, students: ids.size }));
// };

// // JSON for the Fees Reminder tab: one row per student
// exports.getPendingFeesList = async (query = {}) => {
//   let rows = await getPendingRows(query);
//   if (query.overdueOnly === 'true') rows = rows.filter((row) => row.overdue);

//   const students = new Map();
//   for (const row of rows) {
//     const s = students.get(row.id) || {
//       _id: row.id,
//       studentId: row.StudentID,
//       name: row.Name,
//       phone: row.Phone,
//       email: row.Email,
//       course: row.Course,
//       totalPending: 0,
//       overdueAmount: 0,
//       oldestDueDate: row.DueDate, // rows are already sorted by due date
//       fees: [],
//     };
//     s.totalPending = sum(s.totalPending, row.Balance);
//     if (row.overdue) s.overdueAmount = sum(s.overdueAmount, row.Balance);
//     s.fees.push({ feeName: row.FeeName, dueDate: row.DueDate, balance: row.Balance, overdue: row.overdue });
//     students.set(row.id, s);
//   }

//   const all = [...students.values()];
//   const page = Math.max(parseInt(query.page, 10) || 1, 1);
//   const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);

//   return {
//     data: all.slice((page - 1) * limit, page * limit),
//     summary: {
//       totalStudents: all.length,
//       totalPending: rows.reduce((total, row) => sum(total, row.Balance), 0),
//       ...(query.groupBy && { periods: summarize(rows, query.groupBy) }),
//     },
//     meta: { page, limit, total: all.length, totalPages: Math.ceil(all.length / limit) },
//   };
// };

// // Excel workbook (same filters as the list)
// exports.getPendingFeesReport = async (query = {}) => {
//   let rows = await getPendingRows(query);
//   if (query.overdueOnly === 'true') rows = rows.filter((row) => row.overdue);

//   const addSheet = (workbook, name, columns, data) => {
//     const sheet = XLSX.utils.aoa_to_sheet([
//       columns.map(([header]) => header),
//       ...data.map((item) => columns.map(([, key]) => item[key] ?? '')),
//     ]);
//     sheet['!cols'] = columns.map(([, , wch]) => ({ wch }));
//     XLSX.utils.book_append_sheet(workbook, sheet, name);
//   };

//   const workbook = XLSX.utils.book_new();
//   addSheet(workbook, 'Pending Fees', [
//     ['Student ID', 'StudentID', 15],
//     ['Student Name', 'Name', 25],
//     ['Phone', 'Phone', 15],
//     ['Course', 'Course', 25],
//     ['Fee Component', 'FeeName', 20],
//     ['Due Date', 'DueDate', 14],
//     ['Total Due', 'DueAmount', 12],
//     ['Paid', 'PaidAmount', 12],
//     ['Balance', 'Balance', 12],
//     ['Status', 'Status', 10],
//     ['Exam Required', 'RequiredForExam', 15],
//   ], rows);

//   if (query.groupBy) {
//     addSheet(workbook, 'Summary', [
//       ['Period', 'period', 15],
//       ['Students', 'students', 10],
//       ['Pending Amount', 'pendingAmount', 18],
//     ], summarize(rows, query.groupBy));
//   }

//   return workbook;
// };
const XLSX = require('xlsx');
const mongoose = require('mongoose');
const Student = require('../../students/models/Student');
const StudentFee = require('../../fees/models/StudentFee');

const IST_MS = 5.5 * 60 * 60 * 1000;

const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });

// YYYY-MM-DD in Indian time
const toISTDate = (date) =>
  date ? new Date(new Date(date).getTime() + IST_MS).toISOString().slice(0, 10) : '';

const parseDay = (value, name) => {
  const date = new Date(`${value}T00:00:00.000+05:30`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || toISTDate(date) !== value) {
    throw badRequest(`Invalid ${name}. Use YYYY-MM-DD`);
  }
  return date;
};

const endOfDay = (value, name) => new Date(parseDay(value, name).getTime() + 86400000 - 1);

// Priority: date > month > year > fromDate/toDate
const buildDueDateFilter = ({ date, month, year, fromDate, toDate }) => {
  let from = fromDate;
  let to = toDate;

  if (date) {
    from = to = date;
  } else if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw badRequest('Invalid month. Use YYYY-MM');
    const [y, m] = month.split('-').map(Number);
    from = `${month}-01`;
    to = `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}`;
  } else if (year) {
    if (!/^\d{4}$/.test(year)) throw badRequest('Invalid year. Use YYYY');
    from = `${year}-01-01`;
    to = `${year}-12-31`;
  }

  const range = {};
  if (from) range.$gte = parseDay(from, 'fromDate');
  if (to) range.$lte = endOfDay(to, 'toDate');
  if (range.$gte > range.$lte) throw badRequest('fromDate cannot be after toDate');

  return Object.keys(range).length ? { due_date: range } : {};
};

// Remark saved on the Fees Reminder page (latest one per student)
const getRemarkMap = async (studentIds) => {
  const map = new Map();
  if (!studentIds.length) return map;

  const saved = await StudentFee.find({
    student_id: { $in: studentIds },
    fee_remark_at: { $ne: null },
  })
    .select('student_id +fee_remark +fee_remark_at')
    .sort({ fee_remark_at: 1 })
    .lean();

  for (const item of saved) map.set(String(item.student_id), item.fee_remark || '');
  return map;
};

// One row per pending fee / installment
const getPendingRows = async (query = {}) => {
  const { status, courseId, batchId, groupBy } = query;

  if (status && !['pending', 'partial'].includes(status)) {
    throw badRequest('Invalid status. Allowed values: pending, partial');
  }
  if (groupBy && !['month', 'year'].includes(groupBy)) {
    throw badRequest('Invalid groupBy. Allowed values: month, year');
  }
  for (const [name, value] of Object.entries({ courseId, batchId })) {
    if (value && !mongoose.Types.ObjectId.isValid(value)) throw badRequest(`Invalid ${name}`);
  }

  const filter = {
    status: status || { $in: ['pending', 'partial'] },
    ...buildDueDateFilter(query),
  };
  if (courseId) filter.course_id = courseId;
  if (batchId) {
    filter.student_id = { $in: await Student.find({ batch_id: batchId }).distinct('_id') };
  }

  const fees = await StudentFee.find(filter)
    .populate('student_id', 'student_id full_name phone email')
    .populate('course_id', 'name')
    .sort({ due_date: 1 })
    .lean();

  const today = toISTDate(new Date());

  const rows = fees
    .filter((fee) => fee.student_id)
    .map((fee) => {
      const due = Number(fee.amount_due) || 0;
      const paid = Number(fee.amount_paid) || 0;
      const dueDate = toISTDate(fee.due_date);
      return {
        id: String(fee.student_id._id),
        StudentID: fee.student_id.student_id || '',
        Name: fee.student_id.full_name || '',
        Phone: fee.student_id.phone || '',
        Email: fee.student_id.email || '',
        Course: fee.course_id?.name || 'N/A',
        FeeName: fee.fee_name || 'N/A',
        DueDate: dueDate,
        DueAmount: due,
        PaidAmount: paid,
        Balance: Math.round((due - paid) * 100) / 100,
        Status: (fee.status || '').toUpperCase(),
        RequiredForExam: fee.required_for_exam ? 'YES' : 'NO',
        overdue: Boolean(dueDate) && dueDate < today,
      };
    })
    .filter((row) => row.Balance > 0);

  const remarks = await getRemarkMap([...new Set(rows.map((row) => row.id))]);
  rows.forEach((row) => {
    row.Remark = remarks.get(row.id) || '';
  });

  return rows;
};

const sum = (a, b) => Math.round((a + b) * 100) / 100;

const summarize = (rows, groupBy) => {
  const groups = new Map();
  for (const row of rows) {
    const period = row.DueDate.slice(0, groupBy === 'year' ? 4 : 7) || 'No due date';
    const group = groups.get(period) || { period, ids: new Set(), pendingAmount: 0 };
    group.ids.add(row.id);
    group.pendingAmount = sum(group.pendingAmount, row.Balance);
    groups.set(period, group);
  }
  return [...groups.values()].map(({ ids, ...group }) => ({ ...group, students: ids.size }));
};

// JSON for the Fees Reminder tab: one row per student
exports.getPendingFeesList = async (query = {}) => {
  let rows = await getPendingRows(query);
  if (query.overdueOnly === 'true') rows = rows.filter((row) => row.overdue);

  const students = new Map();
  for (const row of rows) {
    const s = students.get(row.id) || {
      _id: row.id,
      studentId: row.StudentID,
      name: row.Name,
      phone: row.Phone,
      email: row.Email,
      course: row.Course,
      remark: row.Remark,
      totalPending: 0,
      overdueAmount: 0,
      oldestDueDate: row.DueDate, // rows are already sorted by due date
      fees: [],
    };
    s.totalPending = sum(s.totalPending, row.Balance);
    if (row.overdue) s.overdueAmount = sum(s.overdueAmount, row.Balance);
    s.fees.push({ feeName: row.FeeName, dueDate: row.DueDate, balance: row.Balance, overdue: row.overdue });
    students.set(row.id, s);
  }

  const all = [...students.values()];
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);

  return {
    data: all.slice((page - 1) * limit, page * limit),
    summary: {
      totalStudents: all.length,
      totalPending: rows.reduce((total, row) => sum(total, row.Balance), 0),
      ...(query.groupBy && { periods: summarize(rows, query.groupBy) }),
    },
    meta: { page, limit, total: all.length, totalPages: Math.ceil(all.length / limit) },
  };
};

// Excel workbook (same filters as the list)
exports.getPendingFeesReport = async (query = {}) => {
  let rows = await getPendingRows(query);
  if (query.overdueOnly === 'true') rows = rows.filter((row) => row.overdue);

  const addSheet = (workbook, name, columns, data) => {
    const sheet = XLSX.utils.aoa_to_sheet([
      columns.map(([header]) => header),
      ...data.map((item) => columns.map(([, key]) => item[key] ?? '')),
    ]);
    sheet['!cols'] = columns.map(([, , wch]) => ({ wch }));
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  };

  const workbook = XLSX.utils.book_new();
  addSheet(workbook, 'Pending Fees', [
    ['Student ID', 'StudentID', 15],
    ['Student Name', 'Name', 25],
    ['Phone', 'Phone', 15],
    ['Course', 'Course', 25],
    ['Fee Component', 'FeeName', 20],
    ['Due Date', 'DueDate', 14],
    ['Total Due', 'DueAmount', 12],
    ['Paid', 'PaidAmount', 12],
    ['Balance', 'Balance', 12],
    ['Status', 'Status', 10],
    ['Exam Required', 'RequiredForExam', 15],
    ['Remark', 'Remark', 30],
  ], rows);

  if (query.groupBy) {
    addSheet(workbook, 'Summary', [
      ['Period', 'period', 15],
      ['Students', 'students', 10],
      ['Pending Amount', 'pendingAmount', 18],
    ], summarize(rows, query.groupBy));
  }

  return workbook;
};