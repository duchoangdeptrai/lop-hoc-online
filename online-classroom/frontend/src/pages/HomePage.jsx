import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  ['📚', 'Khóa học đa dạng', 'Tài liệu PDF, video và bài đọc được giảng viên tổ chức theo từng bài học.'],
  ['📝', 'Bài tập & chấm điểm', 'Nộp bài bằng văn bản hoặc tệp đính kèm, nhận điểm và nhận xét trực tiếp.'],
  ['📈', 'Theo dõi tiến độ', 'Đánh dấu bài đã học và xem phần trăm hoàn thành của từng khóa.'],
];

export default function HomePage() {
  const { user } = useAuth();
  const home = { student: '/my-courses', teacher: '/teacher/dashboard', admin: '/admin' }[user?.role];

  return (
    <div className="container">
      <section className="hero">
        <h1>Học trực tuyến mọi lúc, mọi nơi</h1>
        <p>
          Nền tảng lớp học trực tuyến kết nối giảng viên và sinh viên: tạo khóa học, chia sẻ tài
          liệu, giao bài và theo dõi tiến độ học tập.
        </p>
        <div className="row" style={{ marginTop: 16 }}>
          <Link to="/courses" className="btn secondary">Khám phá khóa học</Link>
          {user ? (
            <Link to={home} className="btn" style={{ background: 'rgba(255,255,255,.2)' }}>
              Vào trang của tôi
            </Link>
          ) : (
            <Link to="/register" className="btn" style={{ background: 'rgba(255,255,255,.2)' }}>
              Đăng ký miễn phí
            </Link>
          )}
        </div>
      </section>

      <div className="grid">
        {FEATURES.map(([icon, title, text]) => (
          <div className="card" key={title}>
            <div style={{ fontSize: '2rem' }}>{icon}</div>
            <h3>{title}</h3>
            <p className="muted">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
