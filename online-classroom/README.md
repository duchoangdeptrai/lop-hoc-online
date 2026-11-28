# Online Classroom — Hệ thống lớp học trực tuyến (MERN)

Giảng viên tạo khóa học, đăng tài liệu, giao bài và chấm điểm; sinh viên ghi danh, học, nộp bài và theo dõi tiến độ; admin quản lý người dùng và danh mục.

## Cách chạy

Yêu cầu: Node.js 20+, MongoDB (local hoặc Atlas).

```bash
# 1. Cài thư viện (backend ở thư mục gốc + frontend)
npm run install:all

# 2. Cấu hình backend: sao chép backend/.env.example -> backend/.env và điền MONGO_URI, JWT_SECRET

# 3. Tạo dữ liệu mẫu (admin, giảng viên, sinh viên, danh mục, 1 khóa học)
npm run seed

# 4. Chạy backend (http://localhost:5000) và frontend (http://localhost:5173) ở 2 terminal
npm run dev
npm run client
```

Frontend đọc `frontend/.env`: `VITE_API_URL=http://localhost:5000/api`, `VITE_SERVER_URL=http://localhost:5000`.

**Tài khoản mẫu (sau `npm run seed`)**

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@classroom.com | Admin@123 |
| Giảng viên | teacher@classroom.com | Teacher@123 |
| Sinh viên | student@classroom.com | Student@123 |

Tài khoản Admin không thể tự đăng ký (chống leo quyền); trang đăng ký chỉ cho chọn Sinh viên / Giảng viên.

## Cấu trúc

```
backend/
  config/        kết nối MongoDB
  models/        User, Category, Course (kèm materials), Enrollment, Assignment, Submission
  routes/        khai báo endpoint + phân quyền
  controllers/   xử lý nghiệp vụ
  middlewares/   auth (JWT, phân quyền), upload (multer), xử lý lỗi
  utils/         httpError, kiểm tra quyền, tính tiến độ
  seed.js        dữ liệu mẫu
frontend/src/
  api/ context/ hooks/ utils/ components/ pages/
```

## API chính

| Nhóm | Endpoint | Quyền |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / Private |
| Danh mục | `GET /api/categories` · `POST/PUT/DELETE /api/categories/:id` | Public · Admin |
| Khóa học | `GET /api/courses` (`?category=&search=&mine=true`), `GET /api/courses/:id` | Public |
| | `POST/PUT/DELETE /api/courses/:id` | Teacher (chủ khóa) / Admin |
| | `POST /api/courses/:id/materials` (file hoặc link), `DELETE .../materials/:materialId` | Teacher (chủ khóa) / Admin |
| | `GET /api/courses/:id/students` | Teacher (chủ khóa) / Admin |
| Ghi danh | `POST /api/enrollments/:courseId`, `GET /api/enrollments/my`, `PATCH /api/enrollments/:courseId/progress` | Student |
| Bài tập | `GET /api/assignments/course/:courseId` | Chủ khóa / SV đã ghi danh |
| | `POST /api/assignments`, `PUT/DELETE /api/assignments/:id` | Teacher (chủ khóa) / Admin |
| Nộp bài | `POST /api/submissions/:assignmentId` (text và/hoặc file), `GET /api/submissions/course/:courseId/my` | Student |
| Chấm điểm | `GET /api/submissions/assignment/:assignmentId`, `PATCH /api/submissions/:id/grade` | Teacher (chủ khóa) / Admin |
| Admin | `GET /api/admin/users`, `PATCH /api/admin/users/:id/toggle-active`, `GET /api/admin/stats` | Admin |

## Đối chiếu yêu cầu đề bài

- **JWT + 3 vai trò**: `authMiddleware.js` (`protect`, `authorize`), mật khẩu băm bằng bcrypt, tài khoản bị khóa không đăng nhập / dùng token được.
- **Giảng viên**: CRUD khóa học, đăng tài liệu (PDF/Word/PPT tải lên, link video — nhúng được YouTube, bài đọc), CRUD bài tập, xem danh sách sinh viên (tiến độ, số bài nộp, tổng điểm), xem bài nộp và chấm điểm + nhận xét.
- **Sinh viên**: xem các lớp đang mở, ghi danh, xem/tải nội dung (chỉ khi đã ghi danh), tick “đã học xong” để tính tiến độ, nộp bài (text hoặc file, nộp lại được đến khi bài được chấm, tự đánh dấu nộp trễ), xem điểm và nhận xét.
- **Admin**: khóa/mở khóa người dùng, CRUD danh mục (không xóa được danh mục đang có khóa học — chỉ ẩn), xem/xóa mọi khóa học, thống kê.
- **Kỹ thuật**: React Functional Components + Hooks, React Context (`AuthContext`), CSS thuần responsive; Express tách Routes/Controllers/Models, xử lý lỗi tập trung (`errorMiddleware.js`); Mongoose với 6 collection (Users, Categories, Courses, Enrollments, Assignments, Submissions).
