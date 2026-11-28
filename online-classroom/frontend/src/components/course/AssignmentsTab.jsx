import { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Alert, Badge, Spinner } from '../ui';
import useFetch from '../../hooks/useFetch';
import SubmissionsPanel from './SubmissionsPanel';
import { apiError, assetUrl, fmtDateTime } from '../../utils/format';

// ISO -> giá trị cho <input type="datetime-local">
const toLocalInput = (d) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};

function AssignmentForm({ initial, onSubmit, onCancel, label }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    dueDate: initial ? toLocalInput(initial.dueDate) : '',
    maxScore: initial?.maxScore ?? 10,
  });
  const [saving, setSaving] = useState(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await onSubmit({ ...form, dueDate: new Date(form.dueDate).toISOString(), maxScore: Number(form.maxScore) });
      if (ok && !initial) setForm({ title: '', description: '', dueDate: '', maxScore: 10 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card flat stack">
      <h4>{initial ? 'Sửa bài tập' : '+ Tạo bài tập mới'}</h4>
      <div>
        <label>Tiêu đề *</label>
        <input type="text" name="title" required value={form.title} onChange={set} />
      </div>
      <div>
        <label>Yêu cầu / đề bài</label>
        <textarea name="description" rows={3} value={form.description} onChange={set} />
      </div>
      <div className="form-grid">
        <div>
          <label>Hạn nộp *</label>
          <input type="datetime-local" name="dueDate" required value={form.dueDate} onChange={set} />
        </div>
        <div>
          <label>Điểm tối đa</label>
          <input type="number" name="maxScore" min={1} step="0.5" value={form.maxScore} onChange={set} />
        </div>
      </div>
      <div className="row">
        <button className="btn" disabled={saving}>{saving ? 'Đang lưu...' : label}</button>
        {onCancel && <button type="button" className="btn secondary" onClick={onCancel}>Hủy</button>}
      </div>
    </form>
  );
}

function SubmitForm({ assignment, submission, onDone, notify }) {
  const [text, setText] = useState(submission?.contentText || '');
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) {
      notify('error', 'Vui lòng nhập nội dung hoặc đính kèm tệp.');
      return;
    }
    setSending(true);
    try {
      const data = new FormData();
      data.append('contentText', text);
      if (file) data.append('file', file);
      const res = await axiosClient.post(`/submissions/${assignment._id}`, data);
      notify('success', res.data.message);
      setFile(null);
      setFileKey((k) => k + 1);
      onDone();
    } catch (err) {
      notify('error', apiError(err, 'Nộp bài thất bại.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="stack" style={{ marginTop: 10 }}>
      <textarea rows={3} placeholder="Nhập nội dung bài làm hoặc link bài làm..." value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <input key={fileKey} type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
        <button className="btn success sm" disabled={sending}>
          {sending ? 'Đang nộp...' : submission ? 'Nộp lại' : 'Nộp bài'}
        </button>
      </div>
    </form>
  );
}

export default function AssignmentsTab({ course, canAccess, isManager, isStudent, notify }) {
  const [editingId, setEditingId] = useState('');
  const [openGradingId, setOpenGradingId] = useState('');

  const { data, error, reload: load } = useFetch(async () => {
    if (!canAccess) return { assignments: [], submissions: {} };
    const res = await axiosClient.get(`/assignments/course/${course._id}`);
    let submissions = {}; // assignmentId -> submission
    if (isStudent) {
      const subs = await axiosClient.get(`/submissions/course/${course._id}/my`);
      submissions = Object.fromEntries(subs.data.submissions.map((s) => [s.assignmentId, s]));
    }
    return { assignments: res.data.assignments, submissions };
  }, [course._id, canAccess, isStudent]);

  const assignments = data?.assignments;
  const submissions = data?.submissions || {};

  const create = async (payload) => {
    try {
      await axiosClient.post('/assignments', { ...payload, courseId: course._id });
      notify('success', 'Đã tạo bài tập mới!');
      load();
      return true;
    } catch (err) {
      notify('error', apiError(err, 'Tạo bài tập thất bại.'));
      return false;
    }
  };

  const update = async (id, payload) => {
    try {
      await axiosClient.put(`/assignments/${id}`, payload);
      notify('success', 'Đã cập nhật bài tập.');
      setEditingId('');
      load();
      return true;
    } catch (err) {
      notify('error', apiError(err, 'Cập nhật bài tập thất bại.'));
      return false;
    }
  };

  const remove = async (a) => {
    if (!window.confirm(`Xóa bài tập "${a.title}"? Toàn bộ bài nộp cũng sẽ bị xóa.`)) return;
    try {
      await axiosClient.delete(`/assignments/${a._id}`);
      notify('success', 'Đã xóa bài tập.');
      load();
    } catch (err) {
      notify('error', apiError(err, 'Xóa bài tập thất bại.'));
    }
  };

  if (!canAccess && !isManager) {
    return <div className="empty">🔒 Ghi danh khóa học để xem và nộp bài tập.</div>;
  }
  if (!data && !error) return <Spinner />;

  return (
    <div className="stack">
      <Alert type="error">{error}</Alert>

      {assignments?.length === 0 ? (
        <div className="empty">Chưa có bài tập nào cho khóa học này.</div>
      ) : (
        (assignments || []).map((a) => {
          const sub = submissions[a._id];
          const overdue = new Date() > new Date(a.dueDate);

          if (editingId === a._id) {
            return (
              <AssignmentForm key={a._id} initial={a} label="Lưu thay đổi" onSubmit={(p) => update(a._id, p)} onCancel={() => setEditingId('')} />
            );
          }

          return (
            <div className="card" key={a._id}>
              <div className="row between">
                <h3 style={{ margin: 0 }}>{a.title}</h3>
                <div className="row">
                  <Badge tone={overdue ? 'danger' : 'success'}>{overdue ? 'Đã quá hạn' : 'Còn hạn'}</Badge>
                  <Badge>Tối đa {a.maxScore} điểm</Badge>
                </div>
              </div>
              <p className="muted small">Hạn nộp: {fmtDateTime(a.dueDate)}</p>
              {a.description && <p style={{ whiteSpace: 'pre-wrap' }}>{a.description}</p>}

              {isStudent && (
                <div className="card flat" style={{ marginTop: 8 }}>
                  {sub ? (
                    <div className="stack">
                      <div className="row">
                        <Badge tone={sub.status === 'graded' ? 'success' : 'warn'}>
                          {sub.status === 'graded' ? 'Đã chấm điểm' : 'Đã nộp, chờ chấm'}
                        </Badge>
                        {sub.isLate && <Badge tone="danger">Nộp trễ</Badge>}
                        <span className="muted small">Nộp lúc {fmtDateTime(sub.submittedAt)}</span>
                      </div>
                      {sub.status === 'graded' && (
                        <div>
                          <strong style={{ fontSize: '1.2rem' }}>Điểm: {sub.score}/{a.maxScore}</strong>
                          {sub.feedback && <p style={{ marginTop: 4 }}>💬 {sub.feedback}</p>}
                        </div>
                      )}
                      {sub.fileUrl && (
                        <a href={assetUrl(sub.fileUrl)} target="_blank" rel="noreferrer">📎 {sub.originalName || 'Tệp đã nộp'}</a>
                      )}
                    </div>
                  ) : (
                    <p className="muted small" style={{ margin: 0 }}>Bạn chưa nộp bài này.</p>
                  )}
                  {sub?.status !== 'graded' && (
                    <SubmitForm assignment={a} submission={sub} onDone={load} notify={notify} />
                  )}
                </div>
              )}

              {isManager && (
                <>
                  <div className="row" style={{ marginTop: 8 }}>
                    <button className="btn secondary sm" onClick={() => setOpenGradingId(openGradingId === a._id ? '' : a._id)}>
                      {openGradingId === a._id ? 'Đóng bài nộp' : `Bài nộp & chấm điểm (${a.gradedCount}/${a.submittedCount} đã chấm)`}
                    </button>
                    <button className="btn secondary sm" onClick={() => setEditingId(a._id)}>Sửa</button>
                    <button className="btn danger-outline sm" onClick={() => remove(a)}>Xóa</button>
                  </div>
                  {openGradingId === a._id && <SubmissionsPanel assignment={a} onGraded={load} />}
                </>
              )}
            </div>
          );
        })
      )}

      {isManager && <AssignmentForm label="Tạo bài tập" onSubmit={create} />}
    </div>
  );
}
