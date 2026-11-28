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
      trim: true,
      default: '',
      // Bài đọc (article) có thể chỉ có nội dung text, không cần link
      required: [
        function () {
          return this.type !== 'article';
        },
        'Vui lòng tải tệp lên hoặc cung cấp đường dẫn',
      ],
    },
    originalName: {
      type: String,
      default: '',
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
    // draft: nháp (chỉ giảng viên thấy) | open: đang mở ghi danh | closed: đã đóng
    status: {
      type: String,
      enum: ['draft', 'open', 'closed'],
      default: 'open',
    },
    materials: [materialSchema],
  },
  { timestamps: true }
);

courseSchema.index({ instructorId: 1 });
courseSchema.index({ categoryId: 1, status: 1 });

module.exports = mongoose.model('Course', courseSchema);