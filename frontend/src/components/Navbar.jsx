import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 24px',
        borderBottom: '1px solid #e5e7eb',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <Link to="/" style={{ fontWeight: 700, textDecoration: 'none' }}>
          Online Classroom
        </Link>
        <Link to="/courses">Khóa học</Link>

        {user?.role === 'student' && <Link to="/my-courses">Khóa học của tôi</Link>}

        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <Link to="/teacher/dashboard">Quản lý giảng dạy</Link>
        )}

        {user?.role === 'admin' && <Link to="/admin/users">Quản trị hệ thống</Link>}
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {user ? (
          <>
            <span>
              <strong>{user.fullName}</strong> ({user.role})
            </span>
            <button onClick={handleLogout}>Đăng xuất</button>
          </>
        ) : (
          <>
            <Link to="/login">Đăng nhập</Link>
            <Link to="/register">Đăng ký</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;