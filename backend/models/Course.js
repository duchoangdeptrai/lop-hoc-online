const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề tài liệu'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['pdf', 'video', 'article'],
      required: [true, 'Vui lòng chọn loại tài liệu'],
    },
    url: {
      type: String,
      required: [true, 'Vui lòng cung cấp đường dẫn file hoặc link'],
      trim: true,
    },
    content: {
      type: String,
      default: '',
    },
    order: {
      type: Number,
      default: 1,
    },
  },
  { _id: true, timestamps: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên khóa học'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả khóa học'],
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Vui lòng chọn danh mục khóa học'],
    },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    thumbnail: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'open', 'closed'],
      default: 'open',
    },
    materials: [materialSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', courseSchema);