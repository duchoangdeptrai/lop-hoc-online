const router = require('express').Router();
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
  getCourseStudents,
} = require('../controllers/courseController');
const { protect, optionalAuth, authorize } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');

const staff = [protect, authorize('teacher', 'admin')];

router.get('/', optionalAuth, getCourses);
router.get('/:id', optionalAuth, getCourseById);

router.post('/', ...staff, createCourse);
router.put('/:id', ...staff, updateCourse);
router.delete('/:id', ...staff, deleteCourse);

router.get('/:id/students', ...staff, getCourseStudents);
router.post('/:id/materials', ...staff, upload.single('file'), addMaterial);
router.delete('/:id/materials/:materialId', ...staff, deleteMaterial);

module.exports = router;
