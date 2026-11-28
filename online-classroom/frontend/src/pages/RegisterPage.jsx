import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/ui';
import { apiError } from '../utils/format';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', role: 'student' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      const { confirm, ...payload } = form; // eslint-disable-line no-unused-vars
      await register(payload);
      setSuccess('Đăng ký thành công! Đang chuyển sang trang đăng nhập...');
      setTimeout(() => navigate('/login'), 1000);
    } catch (err) {
      setError(apiError(err, 'Đăng ký thất bại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="narrow card">
      <h2>Đăng ký tài khoản</h2>
      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>
      <form onSubmit={handleSubmit} className="stack" style={{ marginTop: 12 }}>
        <div>
          <label>Họ và tên</label>
          <input type="text" name="fullName" required value={form.fullName} onChange={set} placeholder="Nguyễn Văn A" />
        </div>
        <div>
          <label>Email</label>
          <input type="email" name="email" required value={form.email} onChange={set} placeholder="email@example.com" />
        </div>
        <div>
          <label>Mật khẩu</label>
          <input type="password" name="password" required minLength={6} value={form.password} onChange={set} placeholder="Tối thiểu 6 ký tự" />
        </div>
        <div>
          <label>Nhập lại mật khẩu</label>
          <input type="password" name="confirm" required value={form.confirm} onChange={set} />
        </div>
        <div>
          <label>Bạn là</label>
          <select name="role" value={form.role} onChange={set}>
            <option value="student">Sinh viên</option>
            <option value="teacher">Giảng viên</option>
          </select>
        </div>
        <button className="btn block" disabled={submitting}>
          {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
      </form>
      <p className="muted" style={{ marginTop: 16 }}>
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </p>
    </div>
  );
}
