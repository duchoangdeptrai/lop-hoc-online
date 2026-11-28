const mongoose = require('mongoose');
const User = require('../models/User');

// @desc    Lấy danh sách tài khoản (hỗ trợ lọc theo role)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role && req.query.role !== 'all') {
      filter.role = req.query.role;
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Khóa hoặc mở khóa tài khoản (giữ nguyên dữ liệu)
// @route   PATCH /api/users/:id/toggle-lock hoặc PATCH /api/users/:id/lock
// @access  Private/Admin
const toggleLockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'ID tài khoản không hợp lệ' });
    }

    const targetUser = await User.findById(id).select('-password');
    if (!targetUser) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
    }

    if (String(targetUser._id) === String(req.user?._id)) {
      return res.status(400).json({ message: 'Không thể tự khóa tài khoản của chính bạn' });
    }

    const currentlyLocked =
      Boolean(targetUser.isLocked) ||
      String(targetUser.status || '').toLowerCase() === 'locked';

    const nextLocked =
      typeof req.body?.isLocked === 'boolean' ? req.body.isLocked : !currentlyLocked;

    targetUser.isLocked = nextLocked;
    targetUser.status = nextLocked ? 'locked' : 'active';

    await targetUser.save();

    res.json({
      success: true,
      message: nextLocked
        ? 'Đã khóa tài khoản thành công'
        : 'Đã mở khóa tài khoản thành công',
      user: targetUser,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  toggleLockUser,
};