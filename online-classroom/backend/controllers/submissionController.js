const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Submission = require('../models/Submission');
const httpError = require('../utils/httpError');
const { canManageCourse, findActiveEnrollment } = require('../utils/access');
const { fixFileName } = require('../middlewares/uploadMiddleware');

const loadAssignmentWithCourse = async (assignmentId) => {
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw httpError(404, 'Không tìm thấy bài tập');
  const course = await Course.findById(assignment.courseId);
  if (!course) throw httpError(404, 'Không tìm thấy khóa học của bài tập');
  return { assignment, course };
};

// @route POST /api/submissions/:assignmentId   @access Student
// multipart: contentText?, file?  — nộp lại được cho đến khi bài được chấm
const submitAssignment = async (req, res) => {
  const { assignment, course } = await loadAssignmentWithCourse(req.params.assignmentId);

  if (!(await findActiveEnrollment(course._id, req.user._id))) {
    throw httpError(403, 'Bạn chưa ghi danh khóa học chứa bài tập này');
  }

  const contentText = (req.body.contentText || '').trim();
  if (!contentText && !req.file) {
    throw httpError(400, 'Vui lòng nhập nội dung hoặc đính kèm tệp bài làm');
  }

  const isLate = new Date() > new Date(assignment.dueDate);
  let submission = await Submission.findOne({
    assignmentId: assignment._id,
    studentId: req.user._id,
  });

  if (submission?.status === 'graded') {
    throw httpError(400, 'Bài làm đã được chấm điểm, không thể nộp lại');
  }

  const isNew = !submission;
  if (isNew) {
    submission = new Submission({ assignmentId: assignment._id, studentId: req.user._id });
  }

  submission.contentText = contentText;
  if (req.file) {
    submission.fileUrl = `/uploads/${req.file.filename}`;
    submission.originalName = fixFileName(req.file.originalname);
  }
  submission.isLate = isLate;
  submission.submittedAt = new Date();
  await submission.save();

  res.status(isNew ? 201 : 200).json({
    success: true,
    message: isNew ? 'Nộp bài thành công' : 'Đã cập nhật bài nộp',
    submission,
  });
};

// @route GET /api/submissions/course/:courseId/my   @access Student
// Toàn bộ bài nộp + điểm của sinh viên trong một khóa học
const getMySubmissionsInCourse = async (req, res) => {
  const assignmentIds = (await Assignment.find({ courseId: req.params.courseId }).select('_id')).map((a) => a._id);
  const submissions = await Submission.find({
    assignmentId: { $in: assignmentIds },
    studentId: req.user._id,
  });
  res.json({ success: true, count: submissions.length, submissions });
};

// @route GET /api/submissions/assignment/:assignmentId   @access Teacher (chủ khóa), Admin
const getSubmissionsByAssignment = async (req, res) => {
  const { assignment, course } = await loadAssignmentWithCourse(req.params.assignmentId);
  if (!canManageCourse(course, req.user)) {
    throw httpError(403, 'Bạn không có quyền xem bài nộp của bài tập này');
  }

  const submissions = await Submission.find({ assignmentId: assignment._id })
    .populate('studentId', 'fullName email avatar')
    .sort({ submittedAt: -1 });

  res.json({ success: true, count: submissions.length, assignment, submissions });
};

// @route PATCH /api/submissions/:id/grade   @access Teacher (chủ khóa), Admin
const gradeSubmission = async (req, res) => {
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw httpError(404, 'Không tìm thấy bài nộp');

  const { assignment, course } = await loadAssignmentWithCourse(submission.assignmentId);
  if (!canManageCourse(course, req.user)) {
    throw httpError(403, 'Bạn không có quyền chấm điểm bài nộp này');
  }

  const { score, feedback } = req.body;
  if (score === undefined || score === null || score === '' || Number.isNaN(Number(score))) {
    throw httpError(400, 'Vui lòng nhập điểm hợp lệ');
  }
  const value = Number(score);
  if (value < 0 || value > assignment.maxScore) {
    throw httpError(400, `Điểm phải nằm trong khoảng 0 đến ${assignment.maxScore}`);
  }

  submission.score = value;
  if (feedback !== undefined) submission.feedback = feedback;
  submission.status = 'graded';
  submission.gradedAt = new Date();
  await submission.save();

  res.json({ success: true, message: 'Đã lưu điểm và nhận xét', submission });
};

module.exports = {
  submitAssignment,
  getMySubmissionsInCourse,
  getSubmissionsByAssignment,
  gradeSubmission,
};
