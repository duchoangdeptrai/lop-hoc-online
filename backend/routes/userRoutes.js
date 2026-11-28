const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/', async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/lock', async (req, res, next) => {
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
});

router.patch('/:id/toggle-lock', async (req, res, next) => {
  req.url = `/${req.params.id}/lock`;
  return router.handle(req, res, next);
});

module.exports = router;