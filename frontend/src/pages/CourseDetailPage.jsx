import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const API_BASE = (axiosClient.defaults.baseURL || 'http://localhost:5000/api').replace(
  /\/api\/?$/,
  ''
);

const buildFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Sinh viên: ghi danh, nộp bài & xem điểm
  const [enrolling, setEnrolling] = useState(false);
  const [submissionText, setSubmissionText] = useState({});
  const [submissionFiles, setSubmissionFiles] = useState({});
  const [mySubmissions, setMySubmissions] = useState({});
  const [submittingId, setSubmittingId] = useState('');

  // Giảng viên: chỉnh sửa/xóa khóa học, thêm bài học, tạo bài tập, chấm điểm
  const [editMode, setEditMode] = useState(false);
  const [editCourse, setEditCourse] = useState({ title: '', description: '' });
  const [deletingCourse, setDeletingCourse] = useState(false);

  const [lessonForm, setLessonForm] = useState({
    title: '',
    videoUrl: '',
    content: '',
  });
  const [addingLesson, setAddingLesson] = useState(false);

  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: 10,
  });
  const [creatingAssignment, setCreatingAssignment] = useState(false);

  const [activeSubmissionsAssignmentId, setActiveSubmissionsAssignmentId] = useState('');
  const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInputs, setGradeInputs] = useState({});
  const [gradingId, setGradingId] = useState('');

  const isTeacher = user && (user.role === 'teacher' || user.role === 'admin');
  const isStudent = user && user.role === 'student';

  const courseOwnerId = String(
    course?.instructorId?._id ||
      course?.instructorId ||
      course?.teacherId?._id ||
      course?.teacherId ||
      course?.instructor?._id ||
      course?.instructor ||
      course?.teacher?._id ||
      course?.teacher ||
      ''
  );
  const currentUserId = String(user?._id || user?.id || '');
  const canManageCourse =
    user?.role === 'admin' ||
    (user?.role === 'teacher' && (!courseOwnerId || courseOwnerId === currentUserId));

  const fetchMySubmissionsForAssignments = useCallback(
    async (list) => {
      if (!user || user.role !== 'student' || !Array.isArray(list) || list.length === 0) {
        setMySubmissions({});
        return;
      }
      const entries = await Promise.all(
        list.map(async (asm) => {
          try {
            const res = await axiosClient.get(`/submissions/my/${asm._id}`);
            return [asm._id, res.data.submission || null];
          } catch {
            return [asm._id, null];
          }
        })
      );
      const map = {};
      const textMap = {};
      for (const [asmId, sub] of entries) {
        map[asmId] = sub;
        if (sub?.contentText) {
          textMap[asmId] = sub.contentText;
        }
      }
      setMySubmissions(map);
      setSubmissionText((prev) => ({ ...textMap, ...prev }));
    },
    [user]
  );

  const fetchCourseDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get(`/courses/${id}`);
      const data = res.data.course || res.data;
      setCourse(data);
      setEditCourse({
        title: data.title || '',
        description: data.description || '',
      });

      let loadedAssignments = [];
      try {
        const assignRes = await axiosClient.get(`/assignments/course/${id}`);
        loadedAssignments = Array.isArray(assignRes.data)
          ? assignRes.data
          : assignRes.data.assignments || [];
      } catch (assignErr) {
        console.error('Lỗi lấy danh sách bài tập:', assignErr.response?.data || assignErr.message);
        loadedAssignments = Array.isArray(data.assignments) ? data.assignments : [];
      }
      setAssignments(loadedAssignments);

      if (user && user.role === 'student') {
        await fetchMySubmissionsForAssignments(loadedAssignments);
        try {
          const enrollRes = await axiosClient.get('/enrollments/my-courses');
          const list = Array.isArray(enrollRes.data)
            ? enrollRes.data
            : enrollRes.data.enrollments || [];
          const already = list.some((item) => {
            const cObj = item.courseId || item.course;
            const cId = cObj?._id || cObj;
            return String(cId) === String(id);
          });
          setEnrolled(already);
        } catch (enrollErr) {
          console.error('Lỗi kiểm tra ghi danh:', enrollErr.response?.data || enrollErr.message);
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Không tải được chi tiết khóa học.'
      );
    } finally {
      setLoading(false);
    }
  }, [id, user, fetchMySubmissionsForAssignments]);

  useEffect(() => {
    fetchCourseDetails();
  }, [fetchCourseDetails]);

  const handleEnroll = async () => {
    if (!user) {
      setStatusMsg('Vui lòng đăng nhập tài khoản học viên để ghi danh.');
      return;
    }
    setEnrolling(true);
    setStatusMsg('');
    try {
      await axiosClient.post(`/courses/${id}/enroll`);
      setEnrolled(true);
      setStatusMsg('Ghi danh khóa học thành công!');
      fetchCourseDetails();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Ghi danh thất bại.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleUpdateCourse = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await axiosClient.put(`/courses/${id}`, editCourse);
      setEditMode(false);
      setStatusMsg('Đã cập nhật thông tin khóa học.');
      fetchCourseDetails();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Cập nhật khóa học thất bại.');
    }
  };

  const handleDeleteCourse = async () => {
    const confirmed = window.confirm('Bạn có chắc chắn muốn xóa khóa học này không?');
    if (!confirmed) return;

    setDeletingCourse(true);
    setStatusMsg('');
    try {
      await axiosClient.delete(`/courses/${id}`);
      navigate('/courses');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Xóa khóa học thất bại.');
      setDeletingCourse(false);
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!lessonForm.title.trim()) return;
    setAddingLesson(true);
    setStatusMsg('');
    try {
      const payload = {
        title: lessonForm.title.trim(),
        type: lessonForm.videoUrl.trim() ? 'video' : 'article',
        url: lessonForm.videoUrl.trim(),
        content: lessonForm.content.trim(),
      };
      await axiosClient.post(`/courses/${id}/lessons`, payload);
      setLessonForm({ title: '', videoUrl: '', content: '' });
      setStatusMsg('Đã thêm bài học mới!');
      fetchCourseDetails();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Thêm bài học thất bại.');
    } finally {
      setAddingLesson(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!assignmentForm.title.trim()) return;
    setCreatingAssignment(true);
    setStatusMsg('');
    try {
      const payload = {
        courseId: id,
        course: id,
        title: assignmentForm.title.trim(),
        description: assignmentForm.description.trim(),
        dueDate: assignmentForm.dueDate || undefined,
        maxScore: Number(assignmentForm.maxScore) || 10,
      };
      const res = await axiosClient.post('/assignments', payload);
      const created = res.data.assignment || res.data;
      setAssignments((prev) => [...prev, created]);
      setAssignmentForm({ title: '', description: '', dueDate: '', maxScore: 10 });
      setStatusMsg('Đã tạo bài tập mới!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Tạo bài tập thất bại.');
    } finally {
      setCreatingAssignment(false);
    }
  };

  const handleSubmitAssignment = async (assignmentId) => {
    const contentText = (submissionText[assignmentId] || '').trim();
    const file = submissionFiles[assignmentId] || null;

    if (!contentText && !file) {
      setStatusMsg('Vui lòng nhập nội dung/link bài làm hoặc chọn file trước khi nộp.');
      return;
    }

    setSubmittingId(assignmentId);
    setStatusMsg('');
    try {
      const formData = new FormData();
      formData.append('contentText', contentText);
      if (file) {
        formData.append('file', file);
      }

      const res = await axiosClient.post(`/submissions/${assignmentId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const savedSub = res.data.submission;
      setMySubmissions((prev) => ({ ...prev, [assignmentId]: savedSub }));
      setSubmissionFiles((prev) => ({ ...prev, [assignmentId]: null }));
      setStatusMsg(res.data.message || 'Nộp bài tập thành công!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Nộp bài thất bại.');
    } finally {
      setSubmittingId('');
    }
  };

  const handleViewSubmissions = async (assignmentId) => {
    if (activeSubmissionsAssignmentId === assignmentId) {
      setActiveSubmissionsAssignmentId('');
      setAssignmentSubmissions([]);
      return;
    }
    setActiveSubmissionsAssignmentId(assignmentId);
    setLoadingSubmissions(true);
    setStatusMsg('');
    try {
      const res = await axiosClient.get(`/submissions/assignment/${assignmentId}`);
      const list = res.data.submissions || [];
      setAssignmentSubmissions(list);

      const nextInputs = {};
      for (const sub of list) {
        nextInputs[sub._id] = {
          score: sub.score ?? '',
          feedback: sub.feedback ?? '',
        };
      }
      setGradeInputs(nextInputs);
    } catch (err) {
      setStatusMsg(
        err.response?.data?.message || 'Không tải được danh sách bài nộp.'
      );
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleGradeSubmission = async (submissionId) => {
    const input = gradeInputs[submissionId] || { score: '', feedback: '' };
    if (input.score === '' || input.score === null || Number.isNaN(Number(input.score))) {
      setStatusMsg('Vui lòng nhập điểm hợp lệ trước khi lưu.');
      return;
    }

    setGradingId(submissionId);
    setStatusMsg('');
    try {
      const res = await axiosClient.patch(`/submissions/${submissionId}/grade`, {
        score: Number(input.score),
        feedback: input.feedback,
      });
      const updated = res.data.submission;
      setAssignmentSubmissions((prev) =>
        prev.map((item) => (item._id === submissionId ? updated : item))
      );
      setStatusMsg(res.data.message || 'Chấm điểm thành công!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Chấm điểm thất bại.');
    } finally {
      setGradingId('');
    }
  };

  if (loading) {
    return <div style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px' }}>Đang tải chi tiết khóa học...</div>;
  }

  if (error) {
    return (
      <div style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px' }}>
        <div style={{ padding: 12, backgroundColor: '#fef2f2', color: '#991b1b', borderRadius: 6 }}>
          {error}
        </div>
        <Link to="/courses" style={{ display: 'inline-block', marginTop: 12 }}>
          ← Quay lại danh sách khóa học
        </Link>
      </div>
    );
  }

  if (!course) return null;

  const lessons = Array.isArray(course.materials)
    ? course.materials
    : Array.isArray(course.lessons)
    ? course.lessons
    : [];

  const instructorObj = course.instructorId || course.instructor || course.teacher || course.createdBy;
  const instructorName =
    instructorObj?.fullName || instructorObj?.name || instructorObj?.email || 'Giảng viên';

  const categoryObj = course.categoryId || course.category;
  const categoryName = categoryObj?.name || categoryObj?.title || 'Chưa phân loại';

  return (
    <div style={{ maxWidth: 960, margin: '24px auto', padding: '0 16px' }}>
      <Link to="/courses" style={{ textDecoration: 'none', color: '#2563eb' }}>
        ← Danh sách khóa học
      </Link>

      {statusMsg && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 6,
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e3a8a',
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Thông tin khóa học */}
      <div
        style={{
          marginTop: 14,
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: 20,
          backgroundColor: '#fff',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#2563eb' }}>
              {categoryName}
            </span>
            <h2 style={{ margin: '6px 0' }}>{course.title}</h2>
            <div style={{ fontSize: 14, color: '#6b7280' }}>
              Giảng viên: <strong>{instructorName}</strong> · {lessons.length} bài học
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {isStudent && (
              <button
                type="button"
                onClick={handleEnroll}
                disabled={enrolled || enrolling}
                style={{
                  padding: '9px 16px',
                  borderRadius: 6,
                  border: 'none',
                  cursor: enrolled ? 'default' : 'pointer',
                  backgroundColor: enrolled ? '#16a34a' : '#1d4ed8',
                  color: '#fff',
                  fontWeight: 600,
                }}
              >
                {enrolled ? '✓ Đã ghi danh' : enrolling ? 'Đang ghi danh...' : 'Ghi danh khóa học'}
              </button>
            )}

            {canManageCourse && (
              <>
                <button
                  type="button"
                  onClick={() => setEditMode((prev) => !prev)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    backgroundColor: '#f9fafb',
                    cursor: 'pointer',
                  }}
                >
                  {editMode ? 'Hủy sửa' : 'Sửa khóa học'}
                </button>

                <button
                  type="button"
                  onClick={handleDeleteCourse}
                  disabled={deletingCourse}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#fff',
                    cursor: deletingCourse ? 'not-allowed' : 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {deletingCourse ? 'Đang xóa...' : 'Xóa khóa học'}
                </button>
              </>
            )}
          </div>
        </div>

        {!editMode ? (
          <p style={{ marginTop: 14, color: '#374151', lineHeight: 1.6 }}>
            {course.description}
          </p>
        ) : (
          <form onSubmit={handleUpdateCourse} style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>
                Tên khóa học
              </label>
              <input
                type="text"
                value={editCourse.title}
                onChange={(e) =>
                  setEditCourse((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>
                Mô tả
              </label>
              <textarea
                rows={3}
                value={editCourse.description}
                onChange={(e) =>
                  setEditCourse((prev) => ({ ...prev, description: e.target.value }))
                }
                required
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
            </div>
            <button
              type="submit"
              style={{
                padding: '8px 14px',
                backgroundColor: '#16a34a',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              Lưu thay đổi
            </button>
          </form>
        )}
      </div>

      {/* Danh sách bài học */}
      <div
        style={{
          marginTop: 20,
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: 20,
          backgroundColor: '#fff',
        }}
      >
        <h3 style={{ marginTop: 0 }}>Danh sách bài học ({lessons.length})</h3>

        {lessons.length === 0 ? (
          <p style={{ color: '#6b7280' }}>Khóa học chưa có bài học nào.</p>
        ) : (
          <ol style={{ paddingLeft: 20, margin: 0 }}>
            {lessons.map((lesson, idx) => {
              const linkUrl = buildFileUrl(lesson.url || lesson.videoUrl || lesson.resourceUrl);
              return (
                <li
                  key={lesson._id || idx}
                  style={{
                    marginBottom: 12,
                    paddingBottom: 12,
                    borderBottom: '1px solid #f3f4f6',
                  }}
                >
                  <div style={{ fontWeight: 600 }}>
                    {lesson.title || `Bài ${idx + 1}`}
                  </div>
                  {lesson.content && (
                    <p style={{ margin: '4px 0', color: '#4b5563', fontSize: 14 }}>
                      {lesson.content}
                    </p>
                  )}
                  {linkUrl && (
                    <a
                      href={linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: 13, color: '#2563eb' }}
                    >
                      Xem tài liệu / video bài học ↗
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {isTeacher && (
          <form
            onSubmit={handleAddLesson}
            style={{
              marginTop: 16,
              paddingTop: 16,
              borderTop: '1px dashed #d1d5db',
            }}
          >
            <h4 style={{ margin: '0 0 10px' }}>+ Thêm bài học mới</h4>
            <div style={{ display: 'grid', gap: 10 }}>
              <input
                type="text"
                placeholder="Tiêu đề bài học *"
                value={lessonForm.title}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
              <input
                type="text"
                placeholder="Link video / tài liệu (tùy chọn)"
                value={lessonForm.videoUrl}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, videoUrl: e.target.value }))
                }
                style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
              <textarea
                rows={2}
                placeholder="Nội dung tóm tắt bài học..."
                value={lessonForm.content}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, content: e.target.value }))
                }
                style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
              <div>
                <button
                  type="submit"
                  disabled={addingLesson}
                  style={{
                    padding: '8px 14px',
                    backgroundColor: '#1d4ed8',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  {addingLesson ? 'Đang thêm...' : 'Thêm bài học'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Bài tập khóa học */}
      <div
        style={{
          marginTop: 20,
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: 20,
          backgroundColor: '#fff',
        }}
      >
        <h3 style={{ marginTop: 0 }}>Bài tập ({assignments.length})</h3>

        {assignments.length === 0 ? (
          <p style={{ color: '#6b7280' }}>Chưa có bài tập nào cho khóa học này.</p>
        ) : (
          <div style={{ display: 'grid', gap: 16 }}>
            {assignments.map((asm) => {
              const mySub = mySubmissions[asm._id];
              const isGradingOpen = activeSubmissionsAssignmentId === asm._id;

              return (
                <div
                  key={asm._id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: 6,
                    padding: 14,
                    backgroundColor: '#fafafa',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>
                      {asm.title}{' '}
                      <span style={{ fontSize: 12, fontWeight: 500, color: '#6b7280' }}>
                        (Tối đa: {asm.maxScore ?? 10} điểm)
                      </span>
                    </div>

                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => handleViewSubmissions(asm._id)}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: isGradingOpen ? '#374151' : '#2563eb',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 13,
                        }}
                      >
                        {isGradingOpen ? 'Ẩn bài nộp' : 'Xem bài nộp & chấm điểm'}
                      </button>
                    )}
                  </div>

                  {asm.description && (
                    <p style={{ margin: '6px 0', color: '#4b5563', fontSize: 14 }}>
                      {asm.description}
                    </p>
                  )}
                  {asm.dueDate && (
                    <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>
                      Hạn nộp: {new Date(asm.dueDate).toLocaleDateString('vi-VN')}
                    </div>
                  )}

                  {/* Sinh viên: Trạng thái bài nộp + Điểm số + Form nộp text/file */}
                  {isStudent && (
                    <div style={{ marginTop: 10 }}>
                      {mySub && (
                        <div
                          style={{
                            padding: 10,
                            borderRadius: 6,
                            backgroundColor: '#f0fdf4',
                            border: '1px solid #bbf7d0',
                            marginBottom: 10,
                            fontSize: 13,
                          }}
                        >
                          <div>
                            <strong>Trạng thái:</strong>{' '}
                            {mySub.status === 'graded' ? 'Đã chấm điểm' : 'Đã nộp'} ·{' '}
                            <strong>Nộp lúc:</strong>{' '}
                            {new Date(mySub.submittedAt || mySub.createdAt).toLocaleString('vi-VN')}
                          </div>
                          {mySub.contentText && (
                            <div style={{ marginTop: 4 }}>
                              <strong>Nội dung / Link:</strong> {mySub.contentText}
                            </div>
                          )}
                          {mySub.fileUrl && (
                            <div style={{ marginTop: 4 }}>
                              <strong>File đã nộp:</strong>{' '}
                              <a
                                href={buildFileUrl(mySub.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: '#15803d', fontWeight: 600 }}
                              >
                                Tải / xem file đính kèm ↗
                              </a>
                            </div>
                          )}
                          <div style={{ marginTop: 6, fontWeight: 600, color: '#166534' }}>
                            Điểm số:{' '}
                            {mySub.score !== null && mySub.score !== undefined
                              ? `${mySub.score} / ${asm.maxScore ?? 10}`
                              : 'Chưa có điểm'}
                          </div>
                          {mySub.feedback && (
                            <div style={{ marginTop: 4, color: '#374151' }}>
                              <strong>Nhận xét của giảng viên:</strong> {mySub.feedback}
                            </div>
                          )}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="Nhập link bài làm hoặc nội dung nộp..."
                          value={submissionText[asm._id] || ''}
                          onChange={(e) =>
                            setSubmissionText((prev) => ({
                              ...prev,
                              [asm._id]: e.target.value,
                            }))
                          }
                          style={{
                            flex: '1 1 220px',
                            padding: 7,
                            borderRadius: 4,
                            border: '1px solid #ccc',
                          }}
                        />
                        <input
                          type="file"
                          onChange={(e) =>
                            setSubmissionFiles((prev) => ({
                              ...prev,
                              [asm._id]: e.target.files?.[0] || null,
                            }))
                          }
                          style={{ fontSize: 13 }}
                        />
                        <button
                          type="button"
                          disabled={submittingId === asm._id}
                          onClick={() => handleSubmitAssignment(asm._id)}
                          style={{
                            padding: '7px 14px',
                            backgroundColor: '#16a34a',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 4,
                            cursor: 'pointer',
                          }}
                        >
                          {submittingId === asm._id
                            ? 'Đang nộp...'
                            : mySub
                            ? 'Nộp lại bài'
                            : 'Nộp bài'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Giảng viên: Danh sách bài nộp & Chấm điểm */}
                  {isTeacher && isGradingOpen && (
                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTop: '1px solid #e5e7eb',
                      }}
                    >
                      <h5 style={{ margin: '0 0 8px' }}>Danh sách bài nộp</h5>
                      {loadingSubmissions ? (
                        <div style={{ fontSize: 13, color: '#6b7280' }}>Đang tải bài nộp...</div>
                      ) : assignmentSubmissions.length === 0 ? (
                        <div style={{ fontSize: 13, color: '#6b7280' }}>
                          Chưa có sinh viên nào nộp bài tập này.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {assignmentSubmissions.map((sub) => {
                            const studentInfo = sub.studentId || {};
                            const studentLabel =
                              studentInfo.fullName ||
                              studentInfo.name ||
                              studentInfo.email ||
                              'Sinh viên';
                            const inputVal = gradeInputs[sub._id] || {
                              score: '',
                              feedback: '',
                            };

                            return (
                              <div
                                key={sub._id}
                                style={{
                                  padding: 10,
                                  borderRadius: 6,
                                  border: '1px solid #d1d5db',
                                  backgroundColor: '#fff',
                                  fontSize: 13,
                                }}
                              >
                                <div style={{ fontWeight: 600 }}>
                                  {studentLabel}{' '}
                                  {studentInfo.email && (
                                    <span style={{ fontWeight: 400, color: '#6b7280' }}>
                                      ({studentInfo.email})
                                    </span>
                                  )}
                                </div>

                                {sub.contentText && (
                                  <div style={{ marginTop: 4 }}>
                                    <strong>Nội dung / Link:</strong> {sub.contentText}
                                  </div>
                                )}

                                {sub.fileUrl && (
                                  <div style={{ marginTop: 4 }}>
                                    <strong>File đính kèm:</strong>{' '}
                                    <a
                                      href={buildFileUrl(sub.fileUrl)}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{ color: '#2563eb' }}
                                    >
                                      Xem / tải file ↗
                                    </a>
                                  </div>
                                )}

                                <div
                                  style={{
                                    display: 'flex',
                                    gap: 8,
                                    marginTop: 8,
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                  }}
                                >
                                  <input
                                    type="number"
                                    min={0}
                                    max={asm.maxScore ?? 10}
                                    step="0.5"
                                    placeholder={`Điểm (0-${asm.maxScore ?? 10})`}
                                    value={inputVal.score}
                                    onChange={(e) =>
                                      setGradeInputs((prev) => ({
                                        ...prev,
                                        [sub._id]: {
                                          ...prev[sub._id],
                                          score: e.target.value,
                                        },
                                      }))
                                    }
                                    style={{
                                      width: 110,
                                      padding: 6,
                                      borderRadius: 4,
                                      border: '1px solid #ccc',
                                    }}
                                  />
                                  <input
                                    type="text"
                                    placeholder="Nhận xét của giảng viên..."
                                    value={inputVal.feedback}
                                    onChange={(e) =>
                                      setGradeInputs((prev) => ({
                                        ...prev,
                                        [sub._id]: {
                                          ...prev[sub._id],
                                          feedback: e.target.value,
                                        },
                                      }))
                                    }
                                    style={{
                                      flex: '1 1 220px',
                                      padding: 6,
                                      borderRadius: 4,
                                      border: '1px solid #ccc',
                                    }}
                                  />
                                  <button
                                    type="button"
                                    disabled={gradingId === sub._id}
                                    onClick={() => handleGradeSubmission(sub._id)}
                                    style={{
                                      padding: '6px 12px',
                                      backgroundColor: '#16a34a',
                                      color: '#fff',
                                      border: 'none',
                                      borderRadius: 4,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {gradingId === sub._id ? 'Đang lưu...' : 'Lưu điểm'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {isTeacher && (
          <form
            onSubmit={handleCreateAssignment}
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: '1px dashed #d1d5db',
            }}
          >
            <h4 style={{ margin: '0 0 10px' }}>+ Tạo bài tập mới</h4>
            <div style={{ display: 'grid', gap: 10 }}>
              <input
                type="text"
                placeholder="Tên bài tập *"
                value={assignmentForm.title}
                onChange={(e) =>
                  setAssignmentForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
              <textarea
                rows={2}
                placeholder="Mô tả yêu cầu bài tập..."
                value={assignmentForm.description}
                onChange={(e) =>
                  setAssignmentForm((prev) => ({ ...prev, description: e.target.value }))
                }
                style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={assignmentForm.dueDate}
                  onChange={(e) =>
                    setAssignmentForm((prev) => ({ ...prev, dueDate: e.target.value }))
                  }
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  placeholder="Điểm tối đa"
                  value={assignmentForm.maxScore}
                  onChange={(e) =>
                    setAssignmentForm((prev) => ({ ...prev, maxScore: e.target.value }))
                  }
                  style={{ width: 130, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                />
              </div>
              <div>
                <button
                  type="submit"
                  disabled={creatingAssignment}
                  style={{
                    padding: '8px 14px',
                    backgroundColor: '#1d4ed8',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  {creatingAssignment ? 'Đang tạo...' : 'Tạo bài tập'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}