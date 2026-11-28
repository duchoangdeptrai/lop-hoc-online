const Category = require('../models/Category');
const Course = require('../models/Course');
const httpError = require('../utils/httpError');

// @route GET /api/categories   @access Public  (?all=true để lấy cả danh mục đã ẩn)
const getCategories = async (req, res) => {
  const filter = req.query.all === 'true' ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ name: 1 });
  res.json({ success: true, count: categories.length, categories });
};

// @route POST /api/categories   @access Admin
const createCategory = async (req, res) => {
  const { name, description } = req.body;
  const category = await Category.create({ name, description });
  res.status(201).json({ success: true, message: 'Tạo danh mục thành công', category });
};

// @route PUT /api/categories/:id   @access Admin
const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Không tìm thấy danh mục');

  ['name', 'description', 'isActive'].forEach((f) => {
    if (req.body[f] !== undefined) category[f] = req.body[f];
  });
  await category.save();

  res.json({ success: true, message: 'Cập nhật danh mục thành công', category });
};

// @route DELETE /api/categories/:id   @access Admin
const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw httpError(404, 'Không tìm thấy danh mục');

  const used = await Course.countDocuments({ categoryId: category._id });
  if (used > 0) {
    throw httpError(400, `Không thể xóa: còn ${used} khóa học thuộc danh mục này. Hãy ẩn danh mục thay vì xóa.`);
  }

  await category.deleteOne();
  res.json({ success: true, message: 'Xóa danh mục thành công' });
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
