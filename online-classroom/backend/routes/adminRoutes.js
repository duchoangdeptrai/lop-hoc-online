const router = require('express').Router();
const { getAllUsers, toggleUserActive, getStats } = require('../controllers/adminController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.get('/stats', getStats);

module.exports = router;
