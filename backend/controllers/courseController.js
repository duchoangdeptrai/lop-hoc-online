const mongoose = require('mongoose');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

const isValidId = (id) => Boolean(id && mongoose.Types.ObjectId.isValid(id));

const isOwnerOrAdmin = (course, user) => {
  const role = (user?.role || '').toLowerCase();
  if (role === 'admin') return true;
  const ownerId = course?.instructorId ? String(course.instructorId) : '';
  const currentId = user?._id ? String(user._id) : '';
  return Boolean(ownerId && currentId && ownerId === currentId);
};

// @desc    Lấy danh sách khóa học (hỗ trợ lọc theo category/categoryId, từ khóa search)
// @route   GET /api/courses
// @access  Public
const getCourses = async (req, res, next) => {
  try {
    const { category, categoryId, search } = req.query;
    const filter = {};

    const catFilter = categoryId || category;
    if (catFilter && isValidId(catFilter)) {
      filter.categoryId = catFilter;
    }

    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const courses = await Course.find(filter)
      .populate('categoryId', 'name')
      .populate('instructorId', 'fullName email avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Lấy chi tiết 1 khóa học (kèm trạng thái đã ghi danh nếu có token)
// @route   GET /api/courses/:id
// @access  Public
const getCourseById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'ID khóa học không hợp lệ' });
    }

    const course = await Course.findById(req.params.id)
      .populate('categoryId', 'name description')
      .populate('instructorId', 'fullName email avatar');

    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    let enrollment = null;
    if (req.user?._id) {
      enrollment = await Enrollment.findOne({
        $and: [
          { $or: [{ courseId: course._id }, { course: course._id }] },
          { $or: [{ studentId: req.user._id }, { student: req.user._id }] },
        ],
      });
    }

    res.json({
      success: true,
      course,
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Tạo khóa học mới
// @route   POST /api/courses
// @access  Private/Teacher,Admin
const createCourse = async (req, res, next) => {
  try {
    const { title, description, category, categoryId, thumbnail, status, materials, lessons } = req.body;
    const finalCategoryId = categoryId || category;

    if (!title || !finalCategoryId) {
      return res.status(400).json({ message: 'Vui lòng nhập tên khóa học và danh mục' });
    }

    const initialMaterials = Array.isArray(materials)
      ? materials
      : Array.isArray(lessons)
      ? lessons
      : [];

    const course = await Course.create({
      title: String(title).trim(),
      description: description || '',
      categoryId: finalCategoryId,
      instructorId: req.user._id,
      thumbnail: thumbnail || '',
      status: status || 'open',
      materials: initialMaterials,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo khóa học thành công',
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cập nhật khóa học
// @route   PUT /api/courses/:id
// @access  Private/Teacher (chủ khóa học), Admin
const updateCourse = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'ID khóa học không hợp lệ' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res.status(403).json({ message: 'Bạn không có quyền sửa khóa học này' });
    }

    if (req.body.title !== undefined) course.title = String(req.body.title).trim();
    if (req.body.description !== undefined) course.description = req.body.description;
    if (req.body.thumbnail !== undefined) course.thumbnail = req.body.thumbnail;
    if (req.body.status !== undefined) course.status = req.body.status;
    if (req.body.materials !== undefined) course.materials = req.body.materials;

    const nextCategory = req.body.categoryId || req.body.category;
    if (nextCategory !== undefined) {
      course.categoryId = nextCategory;
    }

    await course.save();

    res.json({
      success: true,
      message: 'Cập nhật khóa học thành công',
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Xóa khóa học
// @route   DELETE /api/courses/:id
// @access  Private/Teacher (chủ khóa học), Admin
const deleteCourse = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'ID khóa học không hợp lệ' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa khóa học này' });
    }

    await Enrollment.deleteMany({
      $or: [{ courseId: course._id }, { course: course._id }],
    });

    await course.deleteOne();

    res.json({
      success: true,
      message: 'Xóa khóa học thành công',
      deletedId: String(course._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Thêm bài học / tài liệu (pdf, video, article) vào khóa học
// @route   POST /api/courses/:id/lessons
// @access  Private/Teacher (chủ khóa học), Admin
const addLessonToCourse = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'ID khóa học không hợp lệ' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Không tìm thấy khóa học' });
    }

    if (!isOwnerOrAdmin(course, req.user)) {
      return res.status(403).json({ message: 'Bạn không có quyền thêm nội dung cho khóa học này' });
    }

    const { title, type, content, resourceUrl, url, order } = req.body;
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: 'Vui lòng nhập tiêu đề bài học/tài liệu' });
    }

    const fileUrl = req.file
      ? `/uploads/${req.file.filename}`
      : url || resourceUrl || 'https://example.com';
    const normalizedType = ['pdf', 'video', 'article'].includes(type) ? type : 'article';

    course.materials = course.materials || [];
    course.materials.push({
      title: String(title).trim(),
      type: normalizedType,
      url: fileUrl,
      content: content || '',
      order: order || course.materials.length + 1,
    });

    await course.save();

    res.status(201).json({
      success: true,
      message: 'Thêm bài học/tài liệu thành công',
      lesson: course.materials[course.materials.length - 1],
      course,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addLessonToCourse,
};