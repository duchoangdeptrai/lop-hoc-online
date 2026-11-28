# Hệ thống Lớp học Trực tuyến (Online Classroom)
Nền tảng học tập trực tuyến xây dựng theo kiến trúc MERN Stack, cho phép giảng viên tạo khóa học, đăng tải tài liệu, giao bài tập và sinh viên có thể đăng ký tham gia, nộp bài cũng như theo dõi tiến trình học tập của mình.
---
## Cấu trúc thư mục
lop-hoc-online/
├── backend/              # Mã nguồn Server (Node.js & Express.js)
├── frontend/             # Mã nguồn Client (React.js)
├── online-classroom/     # Thư mục tài nguyên/mã nguồn bổ sung của dự án
├── package.json          # Cấu hình dependencies gốc
├── package-lock.json
└── README.md
Công nghệ sử dụng (MERN Stack)
Frontend (React.js): Sử dụng Functional Components và Hooks, quản lý state tập trung bằng Redux hoặc React Context, giao diện responsive (Tailwind CSS / Bootstrap / Material-UI).
Backend (Node.js & Express.js): Xây dựng kiến trúc RESTful API, phân tách rõ ràng các lớp Routes, Controllers, Models và xử lý lỗi (Error Handling).
Cơ sở dữ liệu (MongoDB): Thiết kế lược đồ (Schema) bằng Mongoose với các collection chính: Users, Courses, Enrollments, Assignments.

Tính năng cốt lõi (Core Features)
1. Xác thực và Phân quyền (Authentication & Authorization)
Đăng ký và đăng nhập bảo mật sử dụng JWT (JSON Web Token).
Phân chia 3 vai trò chính: Admin (Quản trị viên), Teacher (Giảng viên), Student (Sinh viên).

2. Chức năng cho Giảng viên (Teacher)
Tạo, xem, cập nhật và xóa (CRUD) các lớp học/khóa học của mình.
Đăng tải tài liệu học tập (PDF, Video link, Bài đọc) vào từng khóa học.
Tạo bài tập (Assignments) cho lớp học.
Xem danh sách sinh viên đã ghi danh và chấm điểm bài tập.

3. Chức năng cho Sinh viên (Student)
Xem danh sách các lớp học đang mở và thực hiện ghi danh (Enroll).
Truy cập nội dung bài học, tải tài liệu do giảng viên cung cấp.
Nộp bài tập (Upload file hoặc text) và xem điểm số của mình.

4. Chức năng Quản trị (Admin)
Quản lý toàn bộ người dùng (Khóa/Mở khóa tài khoản).
Quản lý danh mục khóa học trên toàn hệ thống.
Hướng dẫn cài đặt và khởi chạy (Installation Guide)
1. Yêu cầu môi trường
Đã cài đặt Node.js và MongoDB (hoặc sử dụng MongoDB Atlas).

2. Clone dự án
git clone [https://github.com/duchoangdeptrai/lop-hoc-online.git](https://github.com/duchoangdeptrai/lop-hoc-online.git)
cd lop-hoc-online

3. Cài đặt và chạy Backend
cd backend
npm install

Tạo file .env trong thư mục backend với các biến môi trường cần thiết:
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

Khởi chạy server:
npm start

4. Cài đặt và chạy Frontend
Mở terminal mới tại thư mục gốc của dự án:
cd frontend
npm install
npm start
