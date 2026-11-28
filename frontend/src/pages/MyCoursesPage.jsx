import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function MyCoursesPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyCourses = async () => {
      setLoading(true);
      setError('');
      try {
        let res;
        try {
          res = await axiosClient.get('/enrollments/my-courses');
        } catch {
          res = await axiosClient.get('/enrollments/my');
        }
        const list = Array.isArray(res.data)
          ? res.data
          : res.data.enrollments || res.data.data || [];
        setEnrollments(list);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            'Không tải được danh sách khóa học đã ghi danh.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchMyCourses();
    } else {
      setLoading(false);
    }
  }, [user]);

  const validItems = enrollments.filter((item) => {
    const rawCourse =
      item?.courseId && typeof item.courseId === 'object'
        ? item.courseId
        : item?.course && typeof item.course === 'object'
        ? item.course
        : null;
    return Boolean(rawCourse?._id);
  });

  return (
    <div style={{ maxWidth: 1050, margin: '24px auto', padding: '0 16px' }}>
      <h2>Khóa học đã ghi danh & Tiến độ</h2>
      <p style={{ color: '#555', marginTop: 4 }}>
        Xin chào <strong>{user?.fullName || user?.name || 'Học viên'}</strong>, đây là các lớp bạn đang tham gia.
      </p>

      {loading && <p>Đang tải khóa học của bạn...</p>}

      {!loading && error && (
        <div
          style={{
            padding: 12,
            borderRadius: 6,
            backgroundColor: '#fef2f2',
            color: '#991b1b',
            border: '1px solid #fecaca',
          }}
        >
          {error}
        </div>
      )}

      {!loading && !error && validItems.length === 0 && (
        <div
          style={{
            padding: 20,
            border: '1px dashed #d1d5db',
            borderRadius: 8,
            backgroundColor: '#fafafa',
          }}
        >
          <p style={{ margin: '0 0 12px' }}>Bạn chưa ghi danh khóa học nào.</p>
          <Link
            to="/courses"
            style={{
              display: 'inline-block',
              padding: '8px 14px',
              backgroundColor: '#1d4ed8',
              color: '#fff',
              textDecoration: 'none',
              borderRadius: 6,
            }}
          >
            Khám phá khóa học ngay
          </Link>
        </div>
      )}

      {!loading && !error && validItems.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 18,
            marginTop: 16,
          }}
        >
          {validItems.map((item) => {
            const course =
              item?.courseId && typeof item.courseId === 'object'
                ? item.courseId
                : item.course;
            const courseId = course._id;
            const totalLessons = Array.isArray(course?.materials)
              ? course.materials.length
              : Array.isArray(course?.lessons)
              ? course.lessons.length
              : 0;

            const progress =
              typeof item.progress === 'number'
                ? item.progress
                : Array.isArray(item.completedLessons) && totalLessons > 0
                ? Math.round((item.completedLessons.length / totalLessons) * 100)
                : 0;

            return (
              <div
                key={item._id || courseId}
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: 8,
                  padding: 16,
                  backgroundColor: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h3 style={{ margin: '0 0 8px' }}>
                    {course?.title || 'Khóa học'}
                  </h3>
                  <p style={{ color: '#4b5563', fontSize: 14, margin: '0 0 12px' }}>
                    {course?.description || 'Chưa có mô tả.'}
                  </p>
                </div>

                <div>
                  <div style={{ fontSize: 13, color: '#374151', marginBottom: 6 }}>
                    Tiến độ: <strong>{progress}%</strong>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: 8,
                      backgroundColor: '#e5e7eb',
                      borderRadius: 999,
                      overflow: 'hidden',
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, progress))}%`,
                        height: '100%',
                        backgroundColor: '#16a34a',
                      }}
                    />
                  </div>

                  <Link
                    to={`/courses/${courseId}`}
                    style={{
                      display: 'block',
                      textAlign: 'center',
                      padding: '8px 12px',
                      backgroundColor: '#111827',
                      color: '#fff',
                      textDecoration: 'none',
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    Vào học tiếp
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}