const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const httpError = require('../utils/httpError');

// @route GET /api/admin/users   @access Admin   (?role=&search=)
const getAllUsers = async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (['admin', 'teacher', 'student'].includes(role)) filter.role = role;
  if (search?.trim()) {
    const q = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { fullName: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
  res.json({ success: true, count: users.length, users });
};

// @route PATCH /api/admin/users/:id/toggle-active   @access Admin
const toggleUserActive = async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) throw httpError(404, 'Không tìm thấy người dùng');
  if (user._id.equals(req.user._id)) {
    throw httpError(400, 'Không thể tự khóa tài khoản của chính mình');
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: user.isActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
    user,
  });
};

// @route GET /api/admin/stats   @access Admin
const getStats = async (req, res) => {
  const [students, teachers, admins, courses, enrollments] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ role: 'admin' }),
    Course.countDocuments(),
    Enrollment.countDocuments({ status: { $ne: 'dropped' } }),
  ]);
  res.json({ success: true, stats: { students, teachers, admins, courses, enrollments } });
};

module.exports = { getAllUsers, toggleUserActive, getStats };
