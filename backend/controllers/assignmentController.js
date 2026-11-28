const Assignment = require('../models/Assignment');
const Course = require('../models/Course');

const getOwnerId = (doc) => doc?.instructorId || doc?.instructor || doc?.createdBy;

// @desc    Tạo bài tập mới cho khóa học
// @route   POST /api/assignments
// @access  Private/Teacher,Admin
const createAssignment = async (req, res, next) => {
  try {
    const targetCourseId = req.body.courseId || req.body.course;
    const { title, description, dueDate, maxScore } = req.body;

    if (!targetCourseId || !title) {
      return res
        .status(400)
        .json({ message: 'Vui lòng chọn khóa học và nhập tiêu đề bài tập' });
    }

    const course = await Course.findById(targetCourseId);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    const ownerId = getOwnerId(course);
    const isOwner =
      ownerId && req.user?._id
        ? ownerId.toString() === req.user._id.toString()
        : false;

    if (!isOwner && req.user?.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Bạn không có quyền giao bài tập cho khóa học này' });
    }

    const assignment = await Assignment.create({
      course: targetCourseId,
      courseId: targetCourseId,
      instructor: req.user._id,
      instructorId: req.user._id,
      createdBy: req.user._id,
      title,
      description: description || '',
      dueDate: dueDate || null,
      maxScore: maxScore || 10,
    });

    res.status(201).json({
      success: true,
      message: 'Giao bài tập thành công',
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh sách bài tập theo khóa học
// @route   GET /api/assignments/course/:courseId
// @access  Private
const getAssignmentsByCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    const assignments = await Assignment.find({
      $or: [{ courseId }, { course: courseId }],
    })
      .populate('createdBy', 'fullName email')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({
      success: true,
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy chi tiết 1 bài tập
// @route   GET /api/assignments/:id
// @access  Private
const getAssignmentById = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate(
      'createdBy',
      'fullName email'
    );

    if (!assignment) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    res.json({
      success: true,
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cập nhật bài tập
// @route   PUT /api/assignments/:id
// @access  Private/Teacher (chủ bài tập), Admin
const updateAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    const ownerId = getOwnerId(assignment);
    const isOwner =
      ownerId && req.user?._id
        ? ownerId.toString() === req.user._id.toString()
        : false;

    if (!isOwner && req.user?.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Bạn không có quyền sửa bài tập này' });
    }

    const allowedFields = ['title', 'description', 'dueDate', 'maxScore'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        assignment[field] = req.body[field];
      }
    });

    await assignment.save();

    res.json({
      success: true,
      message: 'Cập nhật bài tập thành công',
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa bài tập
// @route   DELETE /api/assignments/:id
// @access  Private/Teacher (chủ bài tập), Admin
const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    const ownerId = getOwnerId(assignment);
    const isOwner =
      ownerId && req.user?._id
        ? ownerId.toString() === req.user._id.toString()
        : false;

    if (!isOwner && req.user?.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Bạn không có quyền xóa bài tập này' });
    }

    await assignment.deleteOne();

    res.json({
      success: true,
      message: 'Xóa bài tập thành công',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAssignment,
  getAssignmentsByCourse,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
};