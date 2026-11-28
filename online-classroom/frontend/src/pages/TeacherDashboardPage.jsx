import { useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import CourseForm from '../components/CourseForm';
import { Alert, Spinner } from '../components/ui';
import useFetch from '../hooks/useFetch';
import { apiError, fmtDate, STATUS_LABEL } from '../utils/format';

export default function TeacherDashboardPage() {
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const { data, loading, error, reload } = useFetch(
    () => axiosClient.get('/courses', { params: { mine: true } }).then((r) => r.data.courses),
    []
  );
  const { data: categories } = useFetch(
    () => axiosClient.get('/categories').then((r) => r.data.categories),
    []
  );
  const courses = data || [];

  const handleCreate = async (form) => {
    try {
      await axiosClient.post('/courses', form);
      setMsg({ type: 'success', text: 'Tạo khóa học thành công! Vào "Quản lý" để thêm tài liệu và bài tập.' });
      setShowForm(false);
      reload();
    } catch (err) {
      setMsg({ type: 'error', text: apiError(err, 'Tạo khóa học thất bại.') });
    }
  };

  const changeStatus = async (course, status) => {
    try {
      await axiosClient.put(`/courses/${course._id}`, { status });
      reload();
    } catch (err) {
      setMsg({ type: 'error', text: apiError(err, 'Đổi trạng thái thất bại.') });
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Xóa khóa học "${course.title}"? Toàn bộ dữ liệu liên quan sẽ bị xóa.`)) return;
    try {
      await axiosClient.delete(`/courses/${course._id}`);
      setMsg({ type: 'success', text: 'Đã xóa khóa học.' });
      reload();
    } catch (err) {
      setMsg({ type: 'error', text: apiError(err, 'Xóa khóa học thất bại.') });
    }
  };

  const totalStudents = courses.reduce((sum, c) => sum + c.enrollmentCount, 0);

  return (
    <div className="container">
      <div className="row between">
        <div>
          <h1 className="page-title">Quản lý giảng dạy</h1>
          <p className="subtitle">Tạo khóa học, đăng tài liệu, giao bài và chấm điểm.</p>
        </div>
        <button className="btn" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Đóng form' : '+ Tạo khóa học mới'}
        </button>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type={msg.type || 'info'} onClose={() => setMsg({ type: '', text: '' })}>{msg.text}</Alert>

      {showForm && (
        <div style={{ margin: '16px 0' }}>
          <CourseForm categories={categories || []} onSubmit={handleCreate} onCancel={() => setShowForm(false)} submitLabel="Tạo khóa học" />
        </div>
      )}

      <div className="stats" style={{ marginTop: 16 }}>
        <div className="card stat"><b>{courses.length}</b>Khóa học</div>
        <div className="card stat"><b>{courses.filter((c) => c.status === 'open').length}</b>Đang mở</div>
        <div className="card stat"><b>{totalStudents}</b>Lượt ghi danh</div>
      </div>

      {loading ? (
        <Spinner />
      ) : courses.length === 0 && !error ? (
        <div className="empty">Bạn chưa có khóa học nào. Bấm “Tạo khóa học mới” để bắt đầu.</div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Khóa học</th>
                  <th>Danh mục</th>
                  <th>Trạng thái</th>
                  <th>Tài liệu</th>
                  <th>Sinh viên</th>
                  <th>Ngày tạo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c._id}>
                    <td><Link to={`/courses/${c._id}`}><strong>{c.title}</strong></Link></td>
                    <td>{c.categoryId?.name}</td>
                    <td>
                      <select value={c.status} onChange={(e) => changeStatus(c, e.target.value)} style={{ width: 150 }} aria-label="Trạng thái">
                        {Object.entries(STATUS_LABEL).map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                    </td>
                    <td>{c.materialCount}</td>
                    <td>{c.enrollmentCount}</td>
                    <td>{fmtDate(c.createdAt)}</td>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <Link to={`/courses/${c._id}`} className="btn sm">Quản lý</Link>
                        <button className="btn danger-outline sm" onClick={() => handleDelete(c)}>Xóa</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
