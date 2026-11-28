const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const generateToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// @route POST /api/auth/register   @access Public
const register = async (req, res) => {
  const { fullName, email, password, role } = req.body;

  if (!fullName?.trim() || !email || !password) {
    throw httpError(400, 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu');
  }
  if (!EMAIL_RE.test(email)) throw httpError(400, 'Email không hợp lệ');
  if (password.length < 6) throw httpError(400, 'Mật khẩu tối thiểu 6 ký tự');

  const normalizedEmail = email.toLowerCase().trim();
  if (await User.findOne({ email: normalizedEmail })) {
    throw httpError(400, 'Email đã được sử dụng');
  }

  // Chỉ cho phép tự đăng ký student/teacher; admin được tạo qua script seed
  const assignedRole = ['student', 'teacher'].includes(role) ? role : 'student';

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role: assignedRole,
  });

  res.status(201).json({
    success: true,
    message: 'Đăng ký thành công',
    token: generateToken(user._id, user.role),
    user: user.toPublic(),
  });
};

// @route POST /api/auth/login   @access Public
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Vui lòng nhập email và mật khẩu');

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  // Cùng một thông báo cho cả hai trường hợp để không lộ email nào tồn tại
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, 'Email hoặc mật khẩu không chính xác');
  }
  if (!user.isActive) {
    throw httpError(403, 'Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên');
  }

  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    token: generateToken(user._id, user.role),
    user: user.toPublic(),
  });
};

// @route GET /api/auth/me   @access Private
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
};

module.exports = { register, login, getMe };
