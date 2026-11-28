import { Link } from 'react-router-dom';
import { Badge } from './ui';
import { assetUrl, statusTone, STATUS_LABEL } from '../utils/format';

export default function CourseCard({ course, showStatus = false, children }) {
  const thumb = assetUrl(course.thumbnail);
  return (
    <div className="card course-card">
      <div>
        {thumb ? (
          <img className="thumb" src={thumb} alt={course.title} />
        ) : (
          <div className="thumb placeholder">{course.title?.[0]?.toUpperCase()}</div>
        )}
        <div className="body">
          <div className="row between">
            <Badge tone="primary">{course.categoryId?.name || 'Chưa phân loại'}</Badge>
            {showStatus && <Badge tone={statusTone[course.status]}>{STATUS_LABEL[course.status]}</Badge>}
          </div>
          <h3 style={{ marginTop: 8 }}>{course.title}</h3>
          <p className="clamp">{course.description}</p>
        </div>
      </div>
      <div className="footer">
        <div className="row between muted small" style={{ marginBottom: 10 }}>
          <span>GV: {course.instructorId?.fullName || '—'}</span>
          <span>
            {course.materialCount ?? 0} tài liệu · {course.enrollmentCount ?? 0} sinh viên
          </span>
        </div>
        {children || (
          <Link to={`/courses/${course._id}`} className="btn block">Xem chi tiết</Link>
        )}
      </div>
    </div>
  );
}
