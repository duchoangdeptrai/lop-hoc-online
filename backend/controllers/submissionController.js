const mongoose = require('mongoose');
const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const Enrollment = require('../models/Enrollment');

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));

// @desc    Sinh viên nộp hoặc cập nhật bài tập
// @route   POST /api/submissions/:assignmentId
// @access  Private/Student
const submitAssignment = async (req, res, next) => {
  try {
    const assignmentId = req.params.assignmentId || req.body.assignmentId;
    const studentId = req.user?._id;

    if (!isValidId(assignmentId)) {
      return res.status(400).json({ message: 'assignmentId không hợp lệ' });
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    const courseId = assignment.courseId || assignment.course;
    const enrollment = await Enrollment.findOne({
      $and: [
        { $or: [{ courseId }, { course: courseId }] },
        { $or: [{ studentId }, { student: studentId }] },
      ],
    });

    if (!enrollment) {
      return res.status(403).json({
        message: 'Bạn cần ghi danh khóa học trước khi nộp bài tập',
      });
    }

    const contentText = (
      req.body.contentText ??
      req.body.content ??
      req.body.submissionUrl ??
      ''
    ).trim();
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : '';

    if (!contentText && !fileUrl) {
      return res.status(400).json({
        message: 'Vui lòng nhập nội dung/link bài làm hoặc chọn file đính kèm',
      });
    }

    let submission = await Submission.findOne({ assignmentId, studentId });

    if (submission) {
      if (contentText) submission.contentText = contentText;
      if (fileUrl) submission.fileUrl = fileUrl;
      submission.submittedAt = new Date();
      submission.status = 'submitted';
      await submission.save();
    } else {
      submission = await Submission.create({
        assignmentId,
        studentId,
        contentText,
        fileUrl,
        submittedAt: new Date(),
        status: 'submitted',
      });
    }

    res.status(201).json({
      success: true,
      message: 'Nộp bài tập thành công',
      submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Sinh viên xem bài nộp và điểm của mình
// @route   GET /api/submissions/my/:assignmentId
// @access  Private/Student
const getMySubmission = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;
    const studentId = req.user?._id;

    if (!isValidId(assignmentId)) {
      return res.status(400).json({ message: 'assignmentId không hợp lệ' });
    }

    const submission = await Submission.findOne({ assignmentId, studentId });

    res.json({
      success: true,
      submission: submission || null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Giảng viên/Admin xem danh sách bài nộp của bài tập
// @route   GET /api/submissions/assignment/:assignmentId
// @access  Private/Teacher/Admin
const getSubmissionsByAssignment = async (req, res, next) => {
  try {
    const { assignmentId } = req.params;

    if (!isValidId(assignmentId)) {
      return res.status(400).json({ message: 'assignmentId không hợp lệ' });
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    const submissions = await Submission.find({ assignmentId })
      .populate({
        path: 'studentId',
        select: 'fullName name email',
      })
      .sort({ submittedAt: -1 });

    res.json({
      success: true,
      count: submissions.length,
      maxScore: assignment.maxScore ?? 10,
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Giảng viên/Admin chấm điểm bài nộp
// @route   PATCH /api/submissions/:id/grade
// @access  Private/Teacher/Admin
const gradeSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { score, feedback = '' } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({ message: 'ID bài nộp không hợp lệ' });
    }

    const numericScore = Number(score);
    if (
      score === undefined ||
      score === null ||
      score === '' ||
      Number.isNaN(numericScore) ||
      numericScore < 0
    ) {
      return res.status(400).json({ message: 'Điểm số không hợp lệ' });
    }

    const submission = await Submission.findById(id);
    if (!submission) {
      return res.status(404).json({ message: 'Không tìm thấy bài nộp' });
    }

    const assignment = await Assignment.findById(submission.assignmentId);
    const maxScore = assignment?.maxScore ?? 10;

    if (numericScore > maxScore) {
      return res.status(400).json({
        message: `Điểm số không được vượt quá thang điểm tối đa (${maxScore})`,
      });
    }

    submission.score = numericScore;
    submission.feedback = String(feedback).trim();
    submission.status = 'graded';
    await submission.save();

    await submission.populate({
      path: 'studentId',
      select: 'fullName name email',
    });

    res.json({
      success: true,
      message: 'Chấm điểm bài tập thành công',
      submission,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitAssignment,
  getMySubmission,
  getSubmissionsByAssignment,
  gradeSubmission,
};