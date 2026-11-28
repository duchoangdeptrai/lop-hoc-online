const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const httpError = require('../utils/httpError');
const { recalcProgress } = require('../utils/progress');

// @route POST /api/enrollments/:courseId   @access Student
const enrollCourse = async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw httpError(404, 'Không tìm thấy khóa học');
  if (course.status !== 'open') {
    throw httpError(400, 'Khóa học này hiện không mở ghi danh');
  }

  const existing = await Enrollment.findOne({ courseId: course._id, studentId: req.user._id });
  if (existing) throw httpError(400, 'Bạn đã ghi danh khóa học này rồi');

  const enrollment = await Enrollment.create({ courseId: course._id, studentId: req.user._id });
  res.status(201).json({ success: true, message: 'Ghi danh khóa học thành công', enrollment });
};

// @route GET /api/enrollments/my   @access Student
const getMyEnrollments = async (req, res) => {
  const enrollments = await Enrollment.find({ studentId: req.user._id })
    .populate({
      path: 'courseId',
      populate: [
        { path: 'categoryId', select: 'name' },
        { path: 'instructorId', select: 'fullName email' },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  const result = enrollments
    .filter((e) => e.courseId) // bỏ qua khóa học đã bị xóa
    .map((e) => {
      const { materials, ...course } = e.courseId;
      return { ...e, courseId: course, totalMaterials: materials?.length || 0 };
    });

  res.json({ success: true, count: result.length, enrollments: result });
};

// @route PATCH /api/enrollments/:courseId/progress   @access Student
// body: { materialId, completed: true|false }
const updateProgress = async (req, res) => {
  const { materialId, completed = true } = req.body;
  if (!materialId) throw httpError(400, 'Thiếu materialId');

  const course = await Course.findById(req.params.courseId);
  if (!course) throw httpError(404, 'Không tìm thấy khóa học');
  if (!course.materials.id(materialId)) throw httpError(404, 'Không tìm thấy tài liệu trong khóa học');

  const enrollment = await Enrollment.findOne({ courseId: course._id, studentId: req.user._id });
  if (!enrollment) throw httpError(404, 'Bạn chưa ghi danh khóa học này');

  const has = enrollment.completedMaterialIds.some((id) => id.equals(materialId));
  if (completed && !has) enrollment.completedMaterialIds.push(materialId);
  if (!completed && has) {
    enrollment.completedMaterialIds = enrollment.completedMaterialIds.filter((id) => !id.equals(materialId));
  }

  recalcProgress(enrollment, course);
  await enrollment.save();

  res.json({ success: true, message: 'Đã cập nhật tiến độ học tập', enrollment });
};

module.exports = { enrollCourse, getMyEnrollments, updateProgress };
