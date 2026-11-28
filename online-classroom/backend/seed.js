// Tạo dữ liệu mẫu: node backend/seed.js   (hoặc: npm run seed)
// An toàn khi chạy lại: chỉ tạo những gì chưa có.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const User = require('./models/User');
const Category = require('./models/Category');
const Course = require('./models/Course');
const Assignment = require('./models/Assignment');

const ACCOUNTS = [
  { fullName: 'Quản trị viên', email: 'admin@classroom.com', password: 'Admin@123', role: 'admin' },
  { fullName: 'Nguyễn Văn Giảng', email: 'teacher@classroom.com', password: 'Teacher@123', role: 'teacher' },
  { fullName: 'Trần Thị Sinh', email: 'student@classroom.com', password: 'Student@123', role: 'student' },
];

const CATEGORIES = [
  ['Lập trình', 'Các khóa học về lập trình và phát triển phần mềm'],
  ['Cơ sở dữ liệu', 'Thiết kế và quản trị cơ sở dữ liệu'],
  ['Ngoại ngữ', 'Tiếng Anh và các ngoại ngữ khác'],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const users = {};
  for (const acc of ACCOUNTS) {
    let u = await User.findOne({ email: acc.email });
    if (!u) {
      u = await User.create({ ...acc, password: await bcrypt.hash(acc.password, 10) });
      console.log(`+ Tạo tài khoản ${acc.role}: ${acc.email} / ${acc.password}`);
    }
    users[acc.role] = u;
  }

  const cats = {};
  for (const [name, description] of CATEGORIES) {
    cats[name] = (await Category.findOne({ name })) || (await Category.create({ name, description }));
  }

  if (!(await Course.findOne({ instructorId: users.teacher._id }))) {
    const course = await Course.create({
      title: 'Lập trình Web với MERN Stack',
      description: 'Xây dựng ứng dụng web hoàn chỉnh với MongoDB, Express, React và Node.js.',
      categoryId: cats['Lập trình']._id,
      instructorId: users.teacher._id,
      status: 'open',
      materials: [
        { title: 'Giới thiệu khóa học', type: 'article', content: 'Chào mừng bạn đến với khóa học MERN Stack!', order: 1 },
        { title: 'Video: Tổng quan MERN', type: 'video', url: 'https://www.youtube.com/watch?v=7CqJlxBYj-M', order: 2 },
        { title: 'Tài liệu React cơ bản', type: 'pdf', url: 'https://react.dev/', order: 3 },
      ],
    });
    await Assignment.create({
      courseId: course._id,
      createdBy: users.teacher._id,
      title: 'Bài tập 1: Xây dựng REST API',
      description: 'Xây dựng API CRUD cho đối tượng Todo bằng Express và Mongoose.',
      dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000),
      maxScore: 10,
    });
    console.log('+ Tạo khóa học và bài tập mẫu');
  }

  console.log('Seed hoàn tất.');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
