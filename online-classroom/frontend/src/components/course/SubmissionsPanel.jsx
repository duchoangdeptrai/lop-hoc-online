import { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Alert, Badge, Spinner } from '../ui';
import useFetch from '../../hooks/useFetch';
import { apiError, assetUrl, fmtDateTime } from '../../utils/format';

// Giảng viên xem bài nộp & chấm điểm cho một bài tập
export default function SubmissionsPanel({ assignment, onGraded }) {
  const [edits, setEdits] = useState({}); // thay đổi đang nhập: id -> { score?, feedback? }
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [savingId, setSavingId] = useState('');

  const { data: subs, error, reload } = useFetch(
    () => axiosClient.get(`/submissions/assignment/${assignment._id}`).then((r) => r.data.submissions),
    [assignment._id]
  );

  // Giá trị hiển thị = phần đang nhập (nếu có) hoặc dữ liệu từ server
  const valueOf = (s, field) => edits[s._id]?.[field] ?? (field === 'score' ? s.score ?? '' : s.feedback || '');
  const change = (id, field, value) =>
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const save = async (s) => {
    setSavingId(s._id);
    setMsg({ type: '', text: '' });
    try {
      await axiosClient.patch(`/submissions/${s._id}/grade`, {
        score: valueOf(s, 'score'),
        feedback: valueOf(s, 'feedback'),
      });
      setEdits((prev) => ({ ...prev, [s._id]: undefined }));
      setMsg({ type: 'success', text: 'Đã lưu điểm và nhận xét!' });
      reload();
      onGraded?.();
    } catch (err) {
      setMsg({ type: 'error', text: apiError(err, 'Chấm điểm thất bại.') });
    } finally {
      setSavingId('');
    }
  };

  if (!subs && !error) return <Spinner text="Đang tải bài nộp..." />;

  return (
    <div className="stack" style={{ marginTop: 12 }}>
      <Alert type="error">{error}</Alert>
      <Alert type={msg.type || 'info'}>{msg.text}</Alert>
      {subs?.length === 0 ? (
        <p className="muted">Chưa có sinh viên nào nộp bài.</p>
      ) : (
        (subs || []).map((s) => (
          <div key={s._id} className="card flat stack">
            <div className="row between">
              <div>
                <strong>{s.studentId?.fullName || 'Sinh viên đã bị xóa'}</strong>
                <span className="muted small"> · {s.studentId?.email}</span>
              </div>
              <div className="row">
                {s.isLate && <Badge tone="danger">Nộp trễ</Badge>}
                <Badge tone={s.status === 'graded' ? 'success' : 'warn'}>
                  {s.status === 'graded' ? 'Đã chấm' : 'Chờ chấm'}
                </Badge>
              </div>
            </div>
            <div className="muted small">Nộp lúc {fmtDateTime(s.submittedAt)}</div>
            {s.contentText && <div className="article" style={{ marginTop: 0 }}>{s.contentText}</div>}
            {s.fileUrl && (
              <a href={assetUrl(s.fileUrl)} target="_blank" rel="noreferrer">
                📎 {s.originalName || 'Tệp đính kèm'}
              </a>
            )}
            <div className="row">
              <input
                type="number" min={0} max={assignment.maxScore} step="0.25" style={{ width: 110 }}
                placeholder={`Điểm /${assignment.maxScore}`}
                value={valueOf(s, 'score')}
                onChange={(e) => change(s._id, 'score', e.target.value)}
              />
              <input
                type="text" className="grow" placeholder="Nhận xét..."
                value={valueOf(s, 'feedback')}
                onChange={(e) => change(s._id, 'feedback', e.target.value)}
              />
              <button className="btn success sm" disabled={savingId === s._id} onClick={() => save(s)}>
                {savingId === s._id ? 'Đang lưu...' : 'Lưu điểm'}
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
