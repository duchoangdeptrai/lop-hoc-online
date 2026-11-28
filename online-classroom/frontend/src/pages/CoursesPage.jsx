import { useState } from 'react';
import axiosClient from '../api/axiosClient';
import CourseCard from '../components/CourseCard';
import { Alert, Spinner } from '../components/ui';
import useFetch from '../hooks/useFetch';

export default function CoursesPage() {
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // từ khóa đã bấm tìm

  const { data: categories } = useFetch(
    () => axiosClient.get('/categories').then((r) => r.data.categories),
    []
  );
  const { data: courses, loading, error } = useFetch(
    () =>
      axiosClient
        .get('/courses', { params: { category: category || undefined, search: query || undefined } })
        .then((r) => r.data.courses),
    [category, query]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(search.trim());
  };

  return (
    <div className="container">
      <h1 className="page-title">Danh sách khóa học</h1>
      <p className="subtitle">Các lớp học đang mở — chọn một khóa để xem chi tiết và ghi danh.</p>

      <form onSubmit={handleSearch} className="row" style={{ marginBottom: 20 }}>
        <input type="text" className="grow" style={{ flex: '1 1 240px' }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên hoặc mô tả..." />
        <select style={{ width: 200 }} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {(categories || []).map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
        <button className="btn">Tìm kiếm</button>
      </form>

      <Alert type="error">{error}</Alert>
      {loading ? (
        <Spinner text="Đang tải khóa học..." />
      ) : courses?.length === 0 ? (
        <div className="empty">Chưa có khóa học nào phù hợp.</div>
      ) : (
        <div className="grid">
          {(courses || []).map((c) => (
            <CourseCard key={c._id} course={c} />
          ))}
        </div>
      )}
    </div>
  );
}
