const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const httpError = require('../utils/httpError');
const { canManageCourse, findActiveEnrollment, idOf } = require('../utils/access');
const { recalcProgress } = require('../utils/progress');
const { fixFileName } = require('../middlewares/uploadMiddleware');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const loadCourse = async (id) => {
  const course = await Course.findById(id);
  if (!course) throw httpError(404, 'Không tìm thấy khóa học');
  return course;
};

const assertCanManage = (course, user, action = 'thao tác trên') => {
  if (!canManageCourse(course, user)) {
    throw httpError(403, `Bạn không có quyền ${action} khóa học này`);
  }
};

const assertCategoryUsable = async (categoryId) => {
  const category = await Category.findById(categoryId);
  if (!category) throw httpError(400, 'Danh mục không tồn tại');
  if (!category.isActive) throw httpError(400, 'Danh mục này đã bị ẩn');
};

// @route GET /api/courses   @access Public (optionalAuth)
// ?category=&search=&mine=true
const getCourses = async (req, res) => {
  const { category, search, mine } = req.query;
  const filter = {};

  if (category) filter.categoryId = category;
  if (search?.trim()) {
    const q = escapeRegex(search.trim());
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ];
  }

  if (mine === 'true' && req.user) {
    filter.instructorId = req.user._id; // giảng viên xem tất cả khóa của mình (kể cả nháp)
  } else if (req.user?.role !== 'admin') {
    filter.status = 'open'; // người khác chỉ thấy các lớp đang mở
  }

  const courses = await Course.find(filter)
    .populate('categoryId', 'name')
    .populate('instructorId', 'fullName email avatar')
    .sort({ createdAt: -1 })
    .lean();

  const counts = await Enrollment.aggregate([
    { $match: { courseId: { $in: courses.map((c) => c._id) }, status: { $ne: 'dropped' } } },
    { $group: { _id: '$courseId', n: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));

  const result = courses.map(({ materials, ...c }) => ({
    ...c,
    materialCount: materials?.length || 0,
    enrollmentCount: countMap.get(String(c._id)) || 0,
  }));

  res.json({ success: true, count: result.length, courses: result });
};

// @route GET /api/courses/:id   @access Public (optionalAuth)
// Nội dung tài liệu chỉ trả đầy đủ cho giảng viên chủ khóa, admin và sinh viên đã ghi danh
const getCourseById = async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('categoryId', 'name description')
    .populate('instructorId', 'fullName email avatar')
    .lean();
  if (!course) throw httpError(404, 'Không tìm thấy khóa học');

  const isManager = canManageCourse(course, req.user);
  if (course.status === 'draft' && !isManager) {
    throw httpError(404, 'Không tìm thấy khóa học');
  }

  let enrollment = null;
  if (req.user?.role === 'student') {
    enrollment = await findActiveEnrollment(course._id, req.user._id);
  }

  const canAccess = isManager || !!enrollment;
  if (!canAccess) {
    // Khách / chưa ghi danh: chỉ xem mục lục, ẩn link & nội dung
    course.materials = course.materials.map((m) => ({
      _id: m._id,
      title: m.title,
      type: m.type,
      order: m.order,
    }));
  }

  res.json({ success: true, course, enrollment, canAccess, isManager });
};

// @route POST /api/courses   @access Teacher, Admin
const createCourse = async (req, res) => {
  const { title, description, categoryId, thumbnail, status } = req.body;
  if (!title?.trim() || !description?.trim() || !categoryId) {
    throw httpError(400, 'Vui lòng nhập tên khóa học, mô tả và chọn danh mục');
  }
  await assertCategoryUsable(categoryId);

  const course = await Course.create({
    title,
    description,
    categoryId,
    instructorId: req.user._id,
    thumbnail: thumbnail || '',
    status: ['draft', 'open', 'closed'].includes(status) ? status : 'open',
  });

  res.status(201).json({ success: true, message: 'Tạo khóa học thành công', course });
};

// @route PUT /api/courses/:id   @access Teacher (chủ khóa), Admin
const updateCourse = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(course, req.user, 'sửa');

  ['title', 'description', 'thumbnail', 'status'].forEach((f) => {
    if (req.body[f] !== undefined) course[f] = req.body[f];
  });
  if (req.body.categoryId !== undefined && idOf(req.body.categoryId) !== idOf(course.categoryId)) {
    await assertCategoryUsable(req.body.categoryId);
    course.categoryId = req.body.categoryId;
  }

  await course.save();
  res.json({ success: true, message: 'Cập nhật khóa học thành công', course });
};

// @route DELETE /api/courses/:id   @access Teacher (chủ khóa), Admin
const deleteCourse = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(course, req.user, 'xóa');

  // Xóa dữ liệu liên quan để không bị "mồ côi"
  const assignmentIds = (await Assignment.find({ courseId: course._id }).select('_id')).map((a) => a._id);
  await Submission.deleteMany({ assignmentId: { $in: assignmentIds } });
  await Assignment.deleteMany({ courseId: course._id });
  await Enrollment.deleteMany({ courseId: course._id });
  await course.deleteOne();

  res.json({ success: true, message: 'Xóa khóa học thành công' });
};

// @route POST /api/courses/:id/materials   @access Teacher (chủ khóa), Admin
// multipart: title, type(pdf|video|article), url?, content?, file?
const addMaterial = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(course, req.user, 'thêm tài liệu cho');

  const { title, type, url, content } = req.body;
  if (!title?.trim()) throw httpError(400, 'Vui lòng nhập tiêu đề tài liệu');
  if (!['pdf', 'video', 'article'].includes(type)) {
    throw httpError(400, 'Loại tài liệu phải là pdf, video hoặc article');
  }
  if (type === 'article' && !content?.trim()) {
    throw httpError(400, 'Vui lòng nhập nội dung bài đọc');
  }

  course.materials.push({
    title,
    type,
    url: req.file ? `/uploads/${req.file.filename}` : url?.trim() || '',
    originalName: req.file ? fixFileName(req.file.originalname) : '',
    content: content || '',
    order: course.materials.length + 1,
  });
  await course.save();

  res.status(201).json({
    success: true,
    message: 'Đã thêm tài liệu vào khóa học',
    material: course.materials[course.materials.length - 1],
    course,
  });
};

// @route DELETE /api/courses/:id/materials/:materialId   @access Teacher (chủ khóa), Admin
const deleteMaterial = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(course, req.user, 'xóa tài liệu của');

  const material = course.materials.id(req.params.materialId);
  if (!material) throw httpError(404, 'Không tìm thấy tài liệu');
  material.deleteOne();
  course.materials.forEach((m, i) => (m.order = i + 1));
  await course.save();

  // Cập nhật lại tiến độ của sinh viên
  const enrollments = await Enrollment.find({ courseId: course._id });
  await Promise.all(enrollments.map((e) => recalcProgress(e, course).save()));

  res.json({ success: true, message: 'Đã xóa tài liệu', course });
};

// @route GET /api/courses/:id/students   @access Teacher (chủ khóa), Admin
// Danh sách sinh viên ghi danh kèm tiến độ & thống kê bài tập
const getCourseStudents = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(course, req.user, 'xem sinh viên của');

  const enrollments = await Enrollment.find({ courseId: course._id, status: { $ne: 'dropped' } })
    .populate('studentId', 'fullName email avatar isActive')
    .sort({ enrolledAt: -1 })
    .lean();

  const assignments = await Assignment.find({ courseId: course._id }).select('_id maxScore').lean();
  const stats = await Submission.aggregate([
    { $match: { assignmentId: { $in: assignments.map((a) => a._id) } } },
    {
      $group: {
        _id: '$studentId',
        submitted: { $sum: 1 },
        graded: { $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] } },
        totalScore: { $sum: { $ifNull: ['$score', 0] } },
      },
    },
  ]);
  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  const students = enrollments
    .filter((e) => e.studentId)
    .map((e) => {
      const s = statMap.get(String(e.studentId._id));
      return {
        enrollmentId: e._id,
        student: e.studentId,
        enrolledAt: e.enrolledAt,
        progressPercent: e.progressPercent,
        status: e.status,
        submitted: s?.submitted || 0,
        graded: s?.graded || 0,
        totalScore: s?.totalScore || 0,
      };
    });

  res.json({
    success: true,
    count: students.length,
    totalAssignments: assignments.length,
    students,
  });
};

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
  getCourseStudents,
};
