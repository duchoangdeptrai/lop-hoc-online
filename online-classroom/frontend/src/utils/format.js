export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

// Đường dẫn tệp backend trả về dạng "/uploads/xxx" -> URL đầy đủ
export const assetUrl = (u) => (!u ? '' : /^https?:\/\//i.test(u) ? u : `${SERVER_URL}${u}`);

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : '');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('vi-VN') : '');

export const apiError = (err, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại.') =>
  err?.response?.data?.message || (err?.request ? 'Không kết nối được máy chủ.' : fallback);

// Chuyển link YouTube sang dạng nhúng; trả về null nếu không phải YouTube
export const youtubeEmbed = (url = '') => {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
};

export const ROLE_LABEL = { admin: 'Quản trị viên', teacher: 'Giảng viên', student: 'Sinh viên' };
export const STATUS_LABEL = { draft: 'Bản nháp', open: 'Đang mở', closed: 'Đã đóng' };

export const statusTone = { draft: 'warn', open: 'success', closed: '' };
