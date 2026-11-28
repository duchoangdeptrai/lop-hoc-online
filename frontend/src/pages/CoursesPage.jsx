import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function CoursesPage() {
  const { user } = useAuth();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form tạo khóa học cho Giảng viên
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    thumbnail: '',
    price: 0,
  });

  const isTeacher = user && (user.role === 'teacher' || user.role === 'admin');

  const fetchCategories = async () => {
    try {
      const res = await axiosClient.get('/categories');
      const list = Array.isArray(res.data) ? res.data : res.data.categories || [];
      setCategories(list);
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
    }
  };

  const fetchCourses = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await axiosClient.get('/courses', { params });
      const list = Array.isArray(res.data) ? res.data : res.data.courses || [];
      setCourses(list);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Không thể tải danh sách khóa học.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCourses();
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateMessage('');
    try {
      const teacherId = user?._id || user?.id;
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category || undefined,
        categoryId: formData.category || undefined,
        instructorId: teacherId,
        thumbnail: formData.thumbnail.trim() || undefined,
        price: Number(formData.price) || 0,
      };

      await axiosClient.post('/courses', payload);
      setCreateMessage('Tạo khóa học thành công!');
      setFormData({
        title: '',
        description: '',
        category: '',
        thumbnail: '',
        price: 0,
      });
      setShowCreateForm(false);
      fetchCourses();
    } catch (err) {
      setCreateMessage(
        err.response?.data?.message || 'Tạo khóa học thất bại. Kiểm tra lại dữ liệu.'
      );
    } finally {
      setCreating(false);
    }
  };

  const filteredCourses = courses.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.title?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ maxWidth: 1100, margin: '24px auto', padding: '0 16px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Danh sách khóa học</h2>
          <p style={{ margin: '4px 0 0', color: '#555' }}>
            Khám phá các khóa học và bài học trực tuyến
          </p>
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((prev) => !prev);
              setCreateMessage('');
            }}
            style={{
              padding: '10px 16px',
              backgroundColor: '#1d4ed8',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {showCreateForm ? 'Đóng form tạo khóa học' : '+ Tạo khóa học mới'}
          </button>
        )}
      </div>

      {createMessage && (
        <div
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 6,
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e3a8a',
          }}
        >
          {createMessage}
        </div>
      )}

      {/* Form tạo khóa học dành cho Giảng viên */}
      {isTeacher && showCreateForm && (
        <form
          onSubmit={handleCreateCourse}
          style={{
            border: '1px solid #ddd',
            borderRadius: 8,
            padding: 16,
            marginBottom: 24,
            backgroundColor: '#fafafa',
          }}
        >
          <h3 style={{ marginTop: 0 }}>Tạo khóa học mới</h3>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
              Tên khóa học *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleFormChange}
              required
              placeholder="Ví dụ: Lập trình Web với MERN"
              style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
              Mô tả khóa học *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleFormChange}
              required
              rows={3}
              placeholder="Mô tả nội dung, mục tiêu khóa học..."
              style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                Danh mục
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleFormChange}
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name || cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                Học phí (VNĐ)
              </label>
              <input
                type="number"
                name="price"
                min={0}
                value={formData.price}
                onChange={handleFormChange}
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>
                Ảnh bìa (URL - tùy chọn)
              </label>
              <input
                type="text"
                name="thumbnail"
                value={formData.thumbnail}
                onChange={handleFormChange}
                placeholder="https://..."
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            style={{
              padding: '9px 16px',
              backgroundColor: '#16a34a',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {creating ? 'Đang lưu...' : 'Lưu khóa học'}
          </button>
        </form>
      )}

      {/* Thanh tìm kiếm & lọc danh mục */}
      <form
        onSubmit={handleSearchSubmit}
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm khóa học..."
          style={{
            flex: '1 1 240px',
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #ccc',
          }}
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            minWidth: 180,
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #ccc',
          }}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name || cat.title}
            </option>
          ))}
        </select>

        <button
          type="submit"
          style={{
            padding: '8px 16px',
            borderRadius: 6,
            border: '1px solid #ccc',
            backgroundColor: '#f3f4f6',
            cursor: 'pointer',
          }}
        >
          Tìm kiếm
        </button>
      </form>

      {/* Trạng thái tải / lỗi / danh sách */}
      {loading && <p>Đang tải danh sách khóa học...</p>}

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

      {!loading && !error && filteredCourses.length === 0 && (
        <p style={{ color: '#666' }}>Chưa có khóa học nào phù hợp.</p>
      )}

      {!loading && !error && filteredCourses.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 18,
          }}
        >
          {filteredCourses.map((course) => {
            const categoryName =
              course.categoryId?.name ||
              course.categoryId?.title ||
              course.category?.name ||
              course.category?.title ||
              'Chưa phân loại';
            const instructorName =
              course.instructorId?.fullName ||
              course.instructorId?.name ||
              course.instructor?.fullName ||
              course.instructor?.name ||
              course.teacher?.name ||
              course.createdBy?.name ||
              'Giảng viên';
            const lessonsCount = Array.isArray(course.materials)
              ? course.materials.length
              : Array.isArray(course.lessons)
              ? course.lessons.length
              : 0;

            return (
              <div
                key={course._id}
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: 8,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  backgroundColor: '#fff',
                }}
              >
                <div>
                  {course.thumbnail && (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'cover',
                        borderRadius: 6,
                        marginBottom: 12,
                      }}
                    />
                  )}

                  <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>
                    {categoryName}
                  </div>

                  <h3 style={{ margin: '6px 0' }}>{course.title}</h3>

                  <p
                    style={{
                      color: '#4b5563',
                      fontSize: 14,
                      margin: '0 0 12px',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {course.description}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 13,
                      color: '#6b7280',
                      marginBottom: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>GV: {instructorName}</span>
                    <span>{lessonsCount} bài học</span>
                  </div>

                  <Link
                    to={`/courses/${course._id}`}
                    style={{
                      display: 'inline-block',
                      textAlign: 'center',
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '8px 12px',
                      backgroundColor: '#111827',
                      color: '#fff',
                      textDecoration: 'none',
                      borderRadius: 6,
                      fontSize: 14,
                      fontWeight: 500,
                    }}
                  >
                    Xem chi tiết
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