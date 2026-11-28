const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

const resolveCourseId = (req) =>
  req.params.courseId || req.params.id || req.body.courseId || req.body.course;

// @desc    Học viên ghi danh vào khóa học
// @route   POST /api/enrollments/:courseId hoặc POST /api/courses/:id/enroll
// @access  Private/Student
const enrollCourse = async (req, res, next) => {
  try {
    const courseId = resolveCourseId(req);
    const studentId = req.user?._id;

    if (!courseId) {
      return res.status(400).json({ message: 'Thiếu mã khóa học' });
    }

    if (!studentId) {
      return res.status(401).json({ message: 'Không xác định được tài khoản học viên' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    const existing = await Enrollment.findOne({
      $and: [
        { $or: [{ courseId }, { course: courseId }] },
        { $or: [{ studentId }, { student: studentId }] },
      ],
    });

    if (existing) {
      return res.status(400).json({ message: 'Bạn đã ghi danh khóa học này rồi' });
    }

    const enrollment = await Enrollment.create({
      courseId,
      studentId,
      course: courseId,
      student: studentId,
      completedLessons: [],
      progress: 0,
    });

    res.status(201).json({
      success: true,
      message: 'Ghi danh khóa học thành công',
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy danh sách khóa học đã ghi danh của học viên hiện tại
// @route   GET /api/enrollments/my-courses hoặc GET /api/enrollments/my
// @access  Private/Student
const getMyEnrollments = async (req, res, next) => {
  try {
    const studentId = req.user?._id;

    const enrollments = await Enrollment.find({
      $or: [{ studentId }, { student: studentId }],
    })
      .populate([
        {
          path: 'courseId',
          strictPopulate: false,
          populate: [
            { path: 'categoryId', select: 'name', strictPopulate: false },
            { path: 'instructorId', select: 'fullName email', strictPopulate: false },
          ],
        },
        {
          path: 'course',
          strictPopulate: false,
          populate: [
            { path: 'categoryId', select: 'name', strictPopulate: false },
            { path: 'instructorId', select: 'fullName email', strictPopulate: false },
          ],
        },
      ])
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: enrollments.length,
      enrollments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Đánh dấu hoàn thành bài học & tự tính % tiến độ
// @route   PATCH /api/enrollments/:courseId/progress
// @access  Private/Student
const updateProgress = async (req, res, next) => {
  try {
    const courseId = resolveCourseId(req);
    const studentId = req.user?._id;
    const { lessonId } = req.body;

    if (!lessonId) {
      return res.status(400).json({ message: 'Thiếu lessonId' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    const enrollment = await Enrollment.findOne({
      $and: [
        { $or: [{ courseId }, { course: courseId }] },
        { $or: [{ studentId }, { student: studentId }] },
      ],
    });

    if (!enrollment) {
      return res.status(404).json({ message: 'Bạn chưa ghi danh khóa học này' });
    }

    enrollment.completedLessons = enrollment.completedLessons || [];
    const exists = enrollment.completedLessons.some(
      (id) => id.toString() === lessonId.toString()
    );

    if (!exists) {
      enrollment.completedLessons.push(lessonId);
    }

    const totalItems = Array.isArray(course.materials)
      ? course.materials.length
      : Array.isArray(course.lessons)
      ? course.lessons.length
      : 0;

    enrollment.progress =
      totalItems > 0
        ? Math.min(100, Math.round((enrollment.completedLessons.length / totalItems) * 100))
        : 0;

    await enrollment.save();

    res.json({
      success: true,
      message: 'Cập nhật tiến độ học tập thành công',
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  enrollCourse,
  getMyEnrollments,
  updateProgress,
};