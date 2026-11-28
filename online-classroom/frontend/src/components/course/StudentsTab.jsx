import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Alert, ProgressBar, Spinner } from '../ui';
import { apiError, fmtDate } from '../../utils/format';

export default function StudentsTab({ courseId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient
      .get(`/courses/${courseId}/students`)
      .then((res) => setData(res.data))
      .catch((err) => setError(apiError(err, 'Không tải được danh sách sinh viên.')));
  }, [courseId]);

  if (error) return <Alert type="error">{error}</Alert>;
  if (!data) return <Spinner />;

  return (
    <div className="card">
      <h3>Sinh viên đã ghi danh ({data.count})</h3>
      {data.count === 0 ? (
        <p className="muted">Chưa có sinh viên nào ghi danh.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Ngày ghi danh</th>
                <th style={{ minWidth: 140 }}>Tiến độ</th>
                <th>Bài đã nộp</th>
                <th>Đã chấm</th>
                <th>Tổng điểm</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((s) => (
                <tr key={s.enrollmentId}>
                  <td><strong>{s.student.fullName}</strong></td>
                  <td>{s.student.email}</td>
                  <td>{fmtDate(s.enrolledAt)}</td>
                  <td>
                    <div className="small">{s.progressPercent}%</div>
                    <ProgressBar value={s.progressPercent} />
                  </td>
                  <td>{s.submitted}/{data.totalAssignments}</td>
                  <td>{s.graded}</td>
                  <td>{s.totalScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
