import { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { Badge } from '../ui';
import { assetUrl, apiError, youtubeEmbed } from '../../utils/format';

const TYPE_LABEL = { pdf: '📄 Tài liệu', video: '🎬 Video', article: '📖 Bài đọc' };

function MaterialItem({ material, index, canAccess, isManager, isStudent, done, onToggle, onDelete }) {
  const [open, setOpen] = useState(false);
  const url = assetUrl(material.url);
  const embed = material.type === 'video' ? youtubeEmbed(material.url) : null;

  return (
    <div className="item">
      <div className="row between">
        <div>
          <Badge tone="primary">{TYPE_LABEL[material.type]}</Badge>{' '}
          <strong>{index + 1}. {material.title}</strong>
        </div>
        <div className="row">
          {canAccess && isStudent && (
            <label className="check">
              <input type="checkbox" checked={done} onChange={(e) => onToggle(material._id, e.target.checked)} />
              Đã học xong
            </label>
          )}
          {isManager && (
            <button className="btn danger-outline sm" onClick={() => onDelete(material)}>Xóa</button>
          )}
        </div>
      </div>

      {!canAccess ? (
        <p className="muted small" style={{ marginTop: 6 }}>🔒 Ghi danh khóa học để xem nội dung.</p>
      ) : (
        <div style={{ marginTop: 8 }}>
          {material.type === 'article' ? (
            <>
              <button className="btn secondary sm" onClick={() => setOpen((o) => !o)}>
                {open ? 'Ẩn bài đọc' : 'Đọc bài'}
              </button>
              {open && <div className="article">{material.content}</div>}
            </>
          ) : (
            <>
              {material.content && <p className="muted">{material.content}</p>}
              {embed ? (
                <>
                  <button className="btn secondary sm" onClick={() => setOpen((o) => !o)}>
                    {open ? 'Ẩn video' : '▶ Xem video'}
                  </button>
                  {open && (
                    <div className="embed">
                      <iframe src={embed} title={material.title} allowFullScreen />
                    </div>
                  )}
                </>
              ) : (
                url && (
                  <a className="btn secondary sm" href={url} target="_blank" rel="noreferrer" download={material.type === 'pdf' && material.originalName ? material.originalName : undefined}>
                    {material.originalName ? `⬇ Tải ${material.originalName}` : 'Mở liên kết ↗'}
                  </a>
                )
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

const EMPTY = { title: '', type: 'pdf', url: '', content: '' };

export default function MaterialsTab({ course, enrollment, canAccess, isManager, isStudent, onChanged, notify }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [adding, setAdding] = useState(false);
  const [fileKey, setFileKey] = useState(0); // đổi key để reset input file

  const [completed, setCompleted] = useState(null); // cập nhật lạc quan khi tick
  const doneIds = new Set((completed ?? enrollment?.completedMaterialIds ?? []).map(String));

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (file && form.type !== 'article') data.append('file', file);
      await axiosClient.post(`/courses/${course._id}/materials`, data);
      setForm(EMPTY);
      setFile(null);
      setFileKey((k) => k + 1);
      notify('success', 'Đã thêm tài liệu mới!');
      onChanged();
    } catch (err) {
      notify('error', apiError(err, 'Thêm tài liệu thất bại.'));
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (material) => {
    if (!window.confirm(`Xóa tài liệu "${material.title}"?`)) return;
    try {
      await axiosClient.delete(`/courses/${course._id}/materials/${material._id}`);
      notify('success', 'Đã xóa tài liệu.');
      onChanged();
    } catch (err) {
      notify('error', apiError(err, 'Xóa tài liệu thất bại.'));
    }
  };

  const handleToggle = async (materialId, checked) => {
    const prev = [...doneIds];
    setCompleted(checked ? [...prev, materialId] : prev.filter((id) => id !== String(materialId)));
    try {
      await axiosClient.patch(`/enrollments/${course._id}/progress`, { materialId, completed: checked });
      onChanged();
    } catch (err) {
      setCompleted(prev);
      notify('error', apiError(err, 'Không cập nhật được tiến độ.'));
    }
  };

  return (
    <div className="card">
      <h3>Nội dung khóa học ({course.materials.length})</h3>

      {course.materials.length === 0 ? (
        <p className="muted">Khóa học chưa có tài liệu nào.</p>
      ) : (
        course.materials.map((m, i) => (
          <MaterialItem
            key={m._id}
            material={m}
            index={i}
            canAccess={canAccess}
            isManager={isManager}
            isStudent={isStudent}
            done={doneIds.has(String(m._id))}
            onToggle={handleToggle}
            onDelete={handleDelete}
          />
        ))
      )}

      {isManager && (
        <form onSubmit={handleAdd} className="card flat stack" style={{ marginTop: 16 }}>
          <h4>+ Thêm tài liệu</h4>
          <div className="form-grid">
            <div>
              <label>Tiêu đề *</label>
              <input type="text" name="title" required value={form.title} onChange={set} />
            </div>
            <div>
              <label>Loại</label>
              <select name="type" value={form.type} onChange={set}>
                <option value="pdf">Tài liệu (PDF/Word/PPT...)</option>
                <option value="video">Video (link)</option>
                <option value="article">Bài đọc</option>
              </select>
            </div>
          </div>

          {form.type === 'article' ? (
            <div>
              <label>Nội dung bài đọc *</label>
              <textarea name="content" rows={5} required value={form.content} onChange={set} />
            </div>
          ) : (
            <>
              {form.type === 'pdf' && (
                <div>
                  <label>Tải tệp lên (tối đa 25MB)</label>
                  <input key={fileKey} type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
                </div>
              )}
              <div>
                <label>{form.type === 'video' ? 'Link video (YouTube hoặc link bất kỳ) *' : 'Hoặc dán link tài liệu'}</label>
                <input type="url" name="url" required={form.type === 'video' || !file} value={form.url} onChange={set} placeholder="https://..." disabled={form.type === 'pdf' && !!file} />
              </div>
              <div>
                <label>Mô tả ngắn</label>
                <input type="text" name="content" value={form.content} onChange={set} />
              </div>
            </>
          )}

          <div><button className="btn" disabled={adding}>{adding ? 'Đang thêm...' : 'Thêm tài liệu'}</button></div>
        </form>
      )}
    </div>
  );
}
