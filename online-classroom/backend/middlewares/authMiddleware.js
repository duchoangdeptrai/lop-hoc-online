const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const getToken = (req) => {
  const header = req.headers.authorization;
  return header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;
};

// Bắt buộc đăng nhập
const protect = async (req, res, next) => {
  const token = getToken(req);
  if (!token) throw httpError(401, 'Không có token xác thực, vui lòng đăng nhập');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Token không hợp lệ hoặc đã hết hạn');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) throw httpError(401, 'Tài khoản không tồn tại');
  if (!user.isActive) throw httpError(403, 'Tài khoản của bạn đã bị khóa');

  req.user = user;
  next();
};

// Không bắt buộc đăng nhập: có token hợp lệ thì gắn req.user, không thì bỏ qua
const optionalAuth = async (req, res, next) => {
  const token = getToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && user.isActive) req.user = user;
  } catch {
    // token sai -> coi như khách
  }
  next();
};

// Phân quyền theo vai trò
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw httpError(403, `Vai trò "${req.user.role}" không có quyền truy cập chức năng này`);
  }
  next();
};

module.exports = { protect, optionalAuth, authorize };
