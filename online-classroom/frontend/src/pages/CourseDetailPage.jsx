import { useCallback, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, ProgressBar, Spinner } from '../components/ui';
import CourseForm from '../components/CourseForm';
import MaterialsTab from '../components/course/MaterialsTab';
import AssignmentsTab from '../components/course/AssignmentsTab';
import StudentsTab from '../components/course/StudentsTab';
import useFetch from '../hooks/useFetch';
import { apiError, statusTone, STATUS_LABEL } from '../utils/format';

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [msg, setMsg] = useState({ type: '', text: '' });
  const [tab, setTab] = useState('materials');
  const [editing, setEditing] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  const notify = useCallback((type, text) => setMsg({ type, text }), []);
  const isStudent = user?.role === 'student';

  // data = { course, enrollment, canAccess, isManager }. Tải lại khi đổi khóa học hoặc đổi tài khoản
  const { data, loading, error, reload: fetchCourse } = useFetch(
    () => axiosClient.get(`/courses/${id}`).then((r) => r.data),
    [id, user?._id]
  );

  // Danh mục chỉ cần khi mở form sửa khóa học
  const { data: categories } = useFetch(
    () => (editing ? axiosClient.get('/categories').then((r) => r.data.categories) : Promise.resolve([])),
    [editing]
  );

  const handleEnroll = async () => {
    if (!user) return navigate('/login', { state: { from: `/courses/${id}` } });
    setEnrolling(true);
    try {
      await axiosClient.post(`/enrollments/${id}`);
      notify('success', 'Ghi danh khóa học thành công! Bạn có thể bắt đầu học ngay.');
      fetchCourse();
    } catch (err) {
      notify('error', apiError(err, 'Ghi danh thất bại.'));
    } finally {
      setEnrolling(false);
    }
  };

  const handleUpdate = async (form) => {
    try {
      await axiosClient.put(`/courses/${id}`, form);
      notify('success', 'Đã cập nhật khóa học.');
      setEditing(false);
      fetchCourse();
    } catch (err) {
      notify('error', apiError(err, 'Cập nhật khóa học thất bại.'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Xóa khóa học này? Toàn bộ tài liệu, bài tập, bài nộp và ghi danh sẽ bị xóa.')) return;
    try {
      await axiosClient.delete(`/courses/${id}`);
      navigate(user.role === 'admin' ? '/admin' : '/teacher/dashboard');
    } catch (err) {
      notify('error', apiError(err, 'Xóa khóa học thất bại.'));
    }
  };

  if (loading) return <div className="container"><Spinner text="Đang tải khóa học..." /></div>;
  if (error || !data) {
    return (
      <div className="container">
        <Alert type="error">{error || 'Không tìm thấy khóa học.'}</Alert>
        <p><Link to="/courses">← Quay lại danh sách khóa học</Link></p>
      </div>
    );
  }

  const { course, enrollment, canAccess, isManager } = data;
  const enrolled = !!enrollment;

  return (
    <div className="container">
      <Link to={isStudent && enrolled ? '/my-courses' : '/courses'}>← Quay lại</Link>
      <div style={{ height: 12 }} />
      <Alert type={msg.type || 'info'} onClose={() => setMsg({ type: '', text: '' })}>{msg.text}</Alert>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="row">
              <Badge tone="primary">{course.categoryId?.name || 'Chưa phân loại'}</Badge>
              <Badge tone={statusTone[course.status]}>{STATUS_LABEL[course.status]}</Badge>
            </div>
            <h1 className="page-title" style={{ marginTop: 8 }}>{course.title}</h1>
            <p className="muted">
              Giảng viên: <strong>{course.instructorId?.fullName}</strong> · {course.materials.length} tài liệu
            </p>
          </div>

          <div className="row">
            {(isStudent || !user) && (
              enrolled ? (
                <Badge tone="success">✓ Đã ghi danh</Badge>
              ) : course.status === 'open' ? (
                <button className="btn" onClick={handleEnroll} disabled={enrolling}>
                  {enrolling ? 'Đang ghi danh...' : 'Ghi danh khóa học'}
                </button>
              ) : (
                <Badge>Khóa học không mở ghi danh</Badge>
              )
            )}
            {isManager && (
              <>
                <button className="btn secondary" onClick={() => setEditing((e) => !e)}>
                  {editing ? 'Đóng' : 'Sửa khóa học'}
                </button>
                <button className="btn danger-outline" onClick={handleDelete}>Xóa</button>
              </>
            )}
          </div>
        </div>

        {editing ? (
          <div style={{ marginTop: 12 }}>
            <CourseForm
              initial={{
                title: course.title,
                description: course.description,
                categoryId: course.categoryId?._id || '',
                thumbnail: course.thumbnail,
                status: course.status,
              }}
              categories={categories || []}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(false)}
              submitLabel="Lưu thay đổi"
            />
          </div>
        ) : (
          <p style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{course.description}</p>
        )}

        {enrolled && (
          <div style={{ marginTop: 12 }}>
            <div className="row between small" style={{ marginBottom: 4 }}>
              <span>Tiến độ học tập của bạn</span>
              <strong>{enrollment.progressPercent}%</strong>
            </div>
            <ProgressBar value={enrollment.progressPercent} />
          </div>
        )}
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'materials' ? 'active' : ''}`} onClick={() => setTab('materials')}>📚 Nội dung</button>
        <button className={`tab ${tab === 'assignments' ? 'active' : ''}`} onClick={() => setTab('assignments')}>📝 Bài tập</button>
        {isManager && (
          <button className={`tab ${tab === 'students' ? 'active' : ''}`} onClick={() => setTab('students')}>👥 Sinh viên</button>
        )}
      </div>

      {tab === 'materials' && (
        <MaterialsTab
          course={course}
          enrollment={enrollment}
          canAccess={canAccess}
          isManager={isManager}
          isStudent={isStudent}
          onChanged={fetchCourse}
          notify={notify}
        />
      )}
      {tab === 'assignments' && (
        <AssignmentsTab course={course} canAccess={canAccess} isManager={isManager} isStudent={isStudent} notify={notify} />
      )}
      {tab === 'students' && isManager && <StudentsTab courseId={course._id} />}
    </div>
  );
}
