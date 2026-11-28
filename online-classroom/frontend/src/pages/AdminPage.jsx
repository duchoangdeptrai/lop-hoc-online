import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Spinner } from '../components/ui';
import useFetch from '../hooks/useFetch';
import { apiError, fmtDate, ROLE_LABEL, statusTone, STATUS_LABEL } from '../utils/format';

function UsersTab({ notify }) {
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const { data: users, error, reload: load } = useFetch(
    () =>
      axiosClient
        .get('/admin/users', { params: { role: role || undefined, search: query || undefined } })
        .then((r) => r.data.users),
    [role, query]
  );

  const toggle = async (u) => {
    const action = u.isActive ? 'khóa' : 'mở khóa';
    if (!window.confirm(`Bạn muốn ${action} tài khoản ${u.email}?`)) return;
    try {
      const res = await axiosClient.patch(`/admin/users/${u._id}/toggle-active`);
      notify('success', res.data.message);
      load();
    } catch (err) {
      notify('error', apiError(err, 'Thao tác thất bại.'));
    }
  };

  return (
    <div className="card">
      <form className="row" onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }} style={{ marginBottom: 12 }}>
        <input type="text" style={{ flex: '1 1 220px' }} placeholder="Tìm theo tên hoặc email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select style={{ width: 170 }} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Tất cả vai trò</option>
          {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="btn">Tìm</button>
      </form>

      <Alert type="error">{error}</Alert>
      {!users && !error ? <Spinner /> : users?.length === 0 ? (
        <p className="muted">Không có người dùng nào.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Ngày tạo</th><th>Trạng thái</th><th></th></tr>
            </thead>
            <tbody>
              {(users || []).map((u) => {
                const isSelf = u._id === me._id;
                return (
                  <tr key={u._id}>
                    <td><strong>{u.fullName}</strong>{isSelf && <span className="muted"> (bạn)</span>}</td>
                    <td>{u.email}</td>
                    <td><Badge tone={u.role === 'admin' ? 'primary' : ''}>{ROLE_LABEL[u.role]}</Badge></td>
                    <td>{fmtDate(u.createdAt)}</td>
                    <td><Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Hoạt động' : 'Đã khóa'}</Badge></td>
                    <td>
                      <button className={`btn sm ${u.isActive ? 'danger-outline' : 'success'}`} disabled={isSelf} onClick={() => toggle(u)}>
                        {u.isActive ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CategoriesTab({ notify }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [editId, setEditId] = useState('');
  const [editForm, setEditForm] = useState({ name: '', description: '' });

  const { data: cats, error, reload: load } = useFetch(
    () => axiosClient.get('/categories', { params: { all: true } }).then((r) => r.data.categories),
    []
  );

  const run = async (fn, okMsg, failMsg) => {
    try {
      await fn();
      notify('success', okMsg);
      load();
      return true;
    } catch (err) {
      notify('error', apiError(err, failMsg));
      return false;
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (await run(() => axiosClient.post('/categories', form), 'Đã thêm danh mục.', 'Thêm danh mục thất bại.')) {
      setForm({ name: '', description: '' });
    }
  };

  const saveEdit = async () => {
    if (await run(() => axiosClient.put(`/categories/${editId}`, editForm), 'Đã cập nhật danh mục.', 'Cập nhật thất bại.')) {
      setEditId('');
    }
  };

  return (
    <div className="card">
      <form onSubmit={add} className="row" style={{ marginBottom: 16 }}>
        <input type="text" required style={{ flex: '1 1 200px' }} placeholder="Tên danh mục mới *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        <input type="text" style={{ flex: '2 1 260px' }} placeholder="Mô tả (tùy chọn)" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        <button className="btn">+ Thêm danh mục</button>
      </form>

      <Alert type="error">{error}</Alert>
      {!cats && !error ? <Spinner /> : cats?.length === 0 ? (
        <p className="muted">Chưa có danh mục nào.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Tên</th><th>Mô tả</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {(cats || []).map((c) => (
                <tr key={c._id}>
                  {editId === c._id ? (
                    <>
                      <td><input type="text" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} /></td>
                      <td><input type="text" value={editForm.description} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} /></td>
                      <td></td>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <button className="btn success sm" onClick={saveEdit}>Lưu</button>
                          <button className="btn secondary sm" onClick={() => setEditId('')}>Hủy</button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td><strong>{c.name}</strong></td>
                      <td className="muted">{c.description}</td>
                      <td><Badge tone={c.isActive ? 'success' : ''}>{c.isActive ? 'Hiển thị' : 'Đã ẩn'}</Badge></td>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          <button className="btn secondary sm" onClick={() => { setEditId(c._id); setEditForm({ name: c.name, description: c.description }); }}>Sửa</button>
                          <button className="btn secondary sm" onClick={() => run(() => axiosClient.put(`/categories/${c._id}`, { isActive: !c.isActive }), c.isActive ? 'Đã ẩn danh mục.' : 'Đã hiện danh mục.', 'Thao tác thất bại.')}>
                            {c.isActive ? 'Ẩn' : 'Hiện'}
                          </button>
                          <button className="btn danger-outline sm" onClick={() => window.confirm(`Xóa danh mục "${c.name}"?`) && run(() => axiosClient.delete(`/categories/${c._id}`), 'Đã xóa danh mục.', 'Xóa danh mục thất bại.')}>Xóa</button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CoursesTab({ notify }) {
  const { data: courses, error, reload: load } = useFetch(
    () => axiosClient.get('/courses').then((r) => r.data.courses),
    []
  );

  const remove = async (c) => {
    if (!window.confirm(`Xóa khóa học "${c.title}" cùng toàn bộ dữ liệu liên quan?`)) return;
    try {
      await axiosClient.delete(`/courses/${c._id}`);
      notify('success', 'Đã xóa khóa học.');
      load();
    } catch (err) {
      notify('error', apiError(err, 'Xóa khóa học thất bại.'));
    }
  };

  if (!courses && !error) return <Spinner />;

  return (
    <div className="card">
      <Alert type="error">{error}</Alert>
      {courses?.length === 0 ? <p className="muted">Chưa có khóa học nào.</p> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Khóa học</th><th>Danh mục</th><th>Giảng viên</th><th>Trạng thái</th><th>Sinh viên</th><th></th></tr></thead>
            <tbody>
              {(courses || []).map((c) => (
                <tr key={c._id}>
                  <td><Link to={`/courses/${c._id}`}><strong>{c.title}</strong></Link></td>
                  <td>{c.categoryId?.name}</td>
                  <td>{c.instructorId?.fullName}</td>
                  <td><Badge tone={statusTone[c.status]}>{STATUS_LABEL[c.status]}</Badge></td>
                  <td>{c.enrollmentCount}</td>
                  <td><button className="btn danger-outline sm" onClick={() => remove(c)}>Xóa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState('users');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const notify = useCallback((type, text) => setMsg({ type, text }), []);

  const { data: stats } = useFetch(() => axiosClient.get('/admin/stats').then((r) => r.data.stats), [tab]);

  return (
    <div className="container">
      <h1 className="page-title">Quản trị hệ thống</h1>
      <p className="subtitle">Quản lý người dùng, danh mục và khóa học trên toàn hệ thống.</p>

      {stats && (
        <div className="stats">
          <div className="card stat"><b>{stats.students}</b>Sinh viên</div>
          <div className="card stat"><b>{stats.teachers}</b>Giảng viên</div>
          <div className="card stat"><b>{stats.courses}</b>Khóa học</div>
          <div className="card stat"><b>{stats.enrollments}</b>Lượt ghi danh</div>
        </div>
      )}

      <Alert type={msg.type || 'info'} onClose={() => setMsg({ type: '', text: '' })}>{msg.text}</Alert>

      <div className="tabs">
        <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>👥 Người dùng</button>
        <button className={`tab ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>🗂 Danh mục</button>
        <button className={`tab ${tab === 'courses' ? 'active' : ''}`} onClick={() => setTab('courses')}>📚 Khóa học</button>
      </div>

      {tab === 'users' && <UsersTab notify={notify} />}
      {tab === 'categories' && <CategoriesTab notify={notify} />}
      {tab === 'courses' && <CoursesTab notify={notify} />}
    </div>
  );
}
