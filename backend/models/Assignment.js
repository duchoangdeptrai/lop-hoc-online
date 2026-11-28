// models/Assignment.js
const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề bài tập'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập yêu cầu bài tập'],
      trim: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Vui lòng chọn hạn nộp'],
    },
    maxScore: {
      type: Number,
      default: 10,
      min: 1,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Assignment', assignmentSchema);