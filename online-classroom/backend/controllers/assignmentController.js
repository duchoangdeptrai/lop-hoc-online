const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Submission = require('../models/Submission');
const httpError = require('../utils/httpError');
const { canManageCourse, findActiveEnrollment } = require('../utils/access');

const loadCourse = async (id) => {
  const course = await Course.findById(id);
  if (!course) throw httpError(404, 'Không tìm thấy khóa học');
  return course;
};

// Chỉ giảng viên chủ khóa, admin hoặc sinh viên đã ghi danh mới được xem bài tập
const assertCanView = async (course, user) => {
  if (canManageCourse(course, user)) return;
  if (user.role === 'student' && (await findActiveEnrollment(course._id, user._id))) return;
  throw httpError(403, 'Bạn cần ghi danh khóa học để xem bài tập');
};

// @route POST /api/assignments   @access Teacher (chủ khóa), Admin
const createAssignment = async (req, res) => {
  const { courseId, title, description, dueDate, maxScore } = req.body;
  if (!courseId || !title?.trim()) {
    throw httpError(400, 'Vui lòng chọn khóa học và nhập tiêu đề bài tập');
  }
  if (!dueDate) throw httpError(400, 'Vui lòng chọn hạn nộp');

  const course = await loadCourse(courseId);
  if (!canManageCourse(course, req.user)) {
    throw httpError(403, 'Bạn không có quyền giao bài tập cho khóa học này');
  }

  const assignment = await Assignment.create({
    courseId: course._id,
    createdBy: req.user._id,
    title,
    description,
    dueDate,
    maxScore: Number(maxScore) || 10,
  });

  res.status(201).json({ success: true, message: 'Giao bài tập thành công', assignment });
};

// @route GET /api/assignments/course/:courseId   @access Private
const getAssignmentsByCourse = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  await assertCanView(course, req.user);

  const assignments = await Assignment.find({ courseId: course._id }).sort({ dueDate: 1 }).lean();

  // Giảng viên xem thêm số bài đã nộp của từng bài tập
  if (canManageCourse(course, req.user)) {
    const counts = await Submission.aggregate([
      { $match: { assignmentId: { $in: assignments.map((a) => a._id) } } },
      {
        $group: {
          _id: '$assignmentId',
          submitted: { $sum: 1 },
          graded: { $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] } },
        },
      },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c]));
    assignments.forEach((a) => {
      const c = map.get(String(a._id));
      a.submittedCount = c?.submitted || 0;
      a.gradedCount = c?.graded || 0;
    });
  }

  res.json({ success: true, count: assignments.length, assignments });
};

// @route GET /api/assignments/:id   @access Private
const getAssignmentById = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw httpError(404, 'Không tìm thấy bài tập');
  await assertCanView(await loadCourse(assignment.courseId), req.user);
  res.json({ success: true, assignment });
};

// @route PUT /api/assignments/:id   @access Teacher (chủ khóa), Admin
const updateAssignment = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw httpError(404, 'Không tìm thấy bài tập');

  const course = await loadCourse(assignment.courseId);
  if (!canManageCourse(course, req.user)) throw httpError(403, 'Bạn không có quyền sửa bài tập này');

  ['title', 'description', 'dueDate', 'maxScore'].forEach((f) => {
    if (req.body[f] !== undefined) assignment[f] = req.body[f];
  });
  await assignment.save();

  res.json({ success: true, message: 'Cập nhật bài tập thành công', assignment });
};

// @route DELETE /api/assignments/:id   @access Teacher (chủ khóa), Admin
const deleteAssignment = async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw httpError(404, 'Không tìm thấy bài tập');

  const course = await loadCourse(assignment.courseId);
  if (!canManageCourse(course, req.user)) throw httpError(403, 'Bạn không có quyền xóa bài tập này');

  await Submission.deleteMany({ assignmentId: assignment._id });
  await assignment.deleteOne();

  res.json({ success: true, message: 'Xóa bài tập thành công' });
};

module.exports = {
  createAssignment,
  getAssignmentsByCourse,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
};
