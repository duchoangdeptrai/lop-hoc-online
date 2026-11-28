const router = require('express').Router();
const { enrollCourse, getMyEnrollments, updateProgress } = require('../controllers/enrollmentController');
const { protect, authorize } = require('../middlewares/authMiddleware');

router.use(protect, authorize('student'));

router.get('/my', getMyEnrollments);
router.post('/:courseId', enrollCourse);
router.patch('/:courseId/progress', updateProgress);

module.exports = router;
