// Các hàm kiểm tra quyền dùng chung cho Course / Assignment / Submission
const Enrollment = require('../models/Enrollment');

const idOf = (v) => String(v?._id || v);

// Giảng viên sở hữu khóa học hoặc Admin
const canManageCourse = (course, user) =>
  !!user && (user.role === 'admin' || idOf(course.instructorId) === idOf(user._id));

// Sinh viên đang ghi danh (chưa rút) vào khóa học
const findActiveEnrollment = (courseId, studentId) =>
  Enrollment.findOne({ courseId, studentId, status: { $ne: 'dropped' } });

module.exports = { idOf, canManageCourse, findActiveEnrollment };
