import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../utils/format';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="row">
          <Link to="/" className="brand">🎓 Online Classroom</Link>
          <nav className="nav-links">
            <NavLink to="/courses">Khóa học</NavLink>
            {user?.role === 'student' && <NavLink to="/my-courses">Khóa học của tôi</NavLink>}
            {user?.role === 'teacher' && <NavLink to="/teacher/dashboard">Quản lý giảng dạy</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin">Quản trị hệ thống</NavLink>}
          </nav>
        </div>

        <div className="row">
          {user ? (
            <>
              <span className="small">
                <strong>{user.fullName}</strong> · {ROLE_LABEL[user.role]}
              </span>
              <button className="btn secondary sm" onClick={handleLogout}>Đăng xuất</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn secondary sm">Đăng nhập</Link>
              <Link to="/register" className="btn sm">Đăng ký</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
