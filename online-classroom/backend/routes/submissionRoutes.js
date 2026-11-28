const router = require('express').Router();
const {
  submitAssignment,
  getMySubmissionsInCourse,
  getSubmissionsByAssignment,
  gradeSubmission,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');

router.use(protect);

// Sinh viên
router.post('/:assignmentId', authorize('student'), upload.single('file'), submitAssignment);
router.get('/course/:courseId/my', authorize('student'), getMySubmissionsInCourse);

// Giảng viên / Admin
router.get('/assignment/:assignmentId', authorize('teacher', 'admin'), getSubmissionsByAssignment);
router.patch('/:id/grade', authorize('teacher', 'admin'), gradeSubmission);

module.exports = router;
