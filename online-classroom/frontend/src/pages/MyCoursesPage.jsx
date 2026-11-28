import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { Alert, Badge, ProgressBar, Spinner } from '../components/ui';
import { apiError, fmtDate } from '../utils/format';

export default function MyCoursesPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient
      .get('/enrollments/my')
      .then((res) => setEnrollments(res.data.enrollments))
      .catch((err) => setError(apiError(err, 'Không tải được danh sách khóa học đã ghi danh.')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      <h1 className="page-title">Khóa học của tôi</h1>
      <p className="subtitle">Các lớp bạn đã ghi danh và tiến độ học tập.</p>

      <Alert type="error">{error}</Alert>
      {loading ? (
        <Spinner />
      ) : enrollments.length === 0 && !error ? (
        <div className="empty">
          <p>Bạn chưa ghi danh khóa học nào.</p>
          <Link to="/courses" className="btn">Khám phá khóa học</Link>
        </div>
      ) : (
        <div className="grid">
          {enrollments.map((e) => {
            const course = e.courseId;
            return (
              <div className="card stack" key={e._id}>
                <div className="row between">
                  <Badge tone="primary">{course.categoryId?.name || 'Chưa phân loại'}</Badge>
                  <Badge tone={e.status === 'completed' ? 'success' : ''}>
                    {e.status === 'completed' ? 'Hoàn thành' : 'Đang học'}
                  </Badge>
                </div>
                <div>
                  <h3>{course.title}</h3>
                  <p className="muted">GV: {course.instructorId?.fullName} · Ghi danh {fmtDate(e.enrolledAt)}</p>
                </div>
                <div>
                  <div className="row between small" style={{ marginBottom: 4 }}>
                    <span>Tiến độ</span>
                    <strong>
                      {e.progressPercent}% ({e.completedMaterialIds.length}/{e.totalMaterials} tài liệu)
                    </strong>
                  </div>
                  <ProgressBar value={e.progressPercent} />
                </div>
                <Link to={`/courses/${course._id}`} className="btn block">Vào học</Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
