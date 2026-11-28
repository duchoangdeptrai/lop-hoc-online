import { useState } from 'react';

const EMPTY = { title: '', description: '', categoryId: '', thumbnail: '', status: 'open' };

// Form dùng chung cho tạo mới / chỉnh sửa khóa học
export default function CourseForm({ initial, categories, onSubmit, onCancel, submitLabel = 'Lưu' }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [saving, setSaving] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card flat stack">
      <div>
        <label>Tên khóa học *</label>
        <input type="text" name="title" required value={form.title} onChange={set} placeholder="Ví dụ: Lập trình Web với MERN" />
      </div>
      <div>
        <label>Mô tả *</label>
        <textarea name="description" required rows={3} value={form.description} onChange={set} placeholder="Nội dung, mục tiêu khóa học..." />
      </div>
      <div className="form-grid">
        <div>
          <label>Danh mục *</label>
          <select name="categoryId" required value={form.categoryId} onChange={set}>
            <option value="">-- Chọn danh mục --</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Trạng thái</label>
          <select name="status" value={form.status} onChange={set}>
            <option value="open">Đang mở ghi danh</option>
            <option value="draft">Bản nháp (ẩn)</option>
            <option value="closed">Đã đóng</option>
          </select>
        </div>
        <div>
          <label>Ảnh bìa (URL, tùy chọn)</label>
          <input type="text" name="thumbnail" value={form.thumbnail} onChange={set} placeholder="https://..." />
        </div>
      </div>
      <div className="row">
        <button className="btn success" disabled={saving}>{saving ? 'Đang lưu...' : submitLabel}</button>
        {onCancel && (
          <button type="button" className="btn secondary" onClick={onCancel}>Hủy</button>
        )}
      </div>
    </form>
  );
}
