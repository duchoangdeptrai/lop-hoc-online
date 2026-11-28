const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middlewares/authMiddleware');

let adminController = {};
try {
  adminController = require('../controllers/adminController');
} catch {
  adminController = {};
}

router.use(protect, authorize('admin'));

const getAllUsersHandler = async (req, res, next) => {
  if (typeof adminController.getAllUsers === 'function') {
    return adminController.getAllUsers(req, res, next);
  }
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

const updateRoleHandler = async (req, res, next) => {
  if (typeof adminController.updateUserRole === 'function') {
    return adminController.updateUserRole(req, res, next);
  }
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Vai trò không hợp lệ' });
    }
    if (String(id) === String(req.user?._id)) {
      return res.status(400).json({ message: 'Không thể tự đổi vai trò của chính mình' });
    }
    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }
    res.json({ success: true, message: 'Đã cập nhật vai trò người dùng', user });
  } catch (err) {
    next(err);
  }
};

const toggleLockHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'ID người dùng không hợp lệ' });
    }

    const target = await User.findById(id).select('-password');
    if (!target) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    if (String(target._id) === String(req.user?._id)) {
      return res.status(400).json({ message: 'Không thể tự khóa tài khoản của chính mình' });
    }

    const currentlyLocked =
      Boolean(target.isLocked) ||
      String(target.status || '').toLowerCase() === 'locked' ||
      target.isActive === false;

    const nextLocked =
      typeof req.body?.isLocked === 'boolean' ? req.body.isLocked : !currentlyLocked;

    target.isLocked = nextLocked;
    target.status = nextLocked ? 'locked' : 'active';
    target.isActive = !nextLocked;

    await target.save();

    res.json({
      success: true,
      message: nextLocked ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
      user: target,
    });
  } catch (err) {
    next(err);
  }
};

const deleteUserHandler = async (req, res, next) => {
  if (typeof adminController.deleteUser === 'function') {
    return adminController.deleteUser(req, res, next);
  }
  try {
    const { id } = req.params;
    if (String(id) === String(req.user?._id)) {
      return res.status(400).json({ message: 'Không thể tự xóa tài khoản của chính mình' });
    }
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }
    res.json({ success: true, message: 'Đã xóa người dùng' });
  } catch (err) {
    next(err);
  }
};

router.get('/users', getAllUsersHandler);
router.put('/users/:id/role', updateRoleHandler);
router.put('/users/:id', updateRoleHandler);
router.patch('/users/:id/lock', toggleLockHandler);
router.patch('/users/:id/toggle-lock', toggleLockHandler);
router.patch('/users/:id/toggle-active', toggleLockHandler);
router.delete('/users/:id', deleteUserHandler);

module.exports = router;