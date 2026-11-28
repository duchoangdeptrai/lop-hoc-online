const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const {
  submitAssignment,
  getMySubmission,
  getSubmissionsByAssignment,
  gradeSubmission,
} = require('../controllers/submissionController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage });

router.use(protect);

router.post('/:assignmentId', authorize('student'), upload.single('file'), submitAssignment);
router.get('/my/:assignmentId', authorize('student'), getMySubmission);
router.get('/assignment/:assignmentId', authorize('teacher', 'admin'), getSubmissionsByAssignment);
router.patch('/:id/grade', authorize('teacher', 'admin'), gradeSubmission);

module.exports = router;