// backend/routes/assignmentRoutes.js
const express = require('express');
const router = express.Router();

const {
  createAssignment,
  getAssignmentsByCourse,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
} = require('../controllers/assignmentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/course/:courseId', getAssignmentsByCourse);
router.get('/:id', getAssignmentById);

router.post('/', authorize('teacher', 'admin'), createAssignment);
router.put('/:id', authorize('teacher', 'admin'), updateAssignment);
router.delete('/:id', authorize('teacher', 'admin'), deleteAssignment);

module.exports = router;