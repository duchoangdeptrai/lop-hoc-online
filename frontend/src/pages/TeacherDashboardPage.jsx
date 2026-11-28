import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function TeacherDashboardPage() {
  const { user } = useAuth();

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [submissions, setSubmissions] = useState([]);

  const [gradeInputs, setGradeInputs] = useState({});
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  // Form tạo bài tập nhanh ngay trên Dashboard
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    dueDate: '',
  });
  const [creatingAssignment, setCreatingAssignment] = useState(false);

  const fetchCourses = useCallback(async () => {
    setLoadingCourses(true);
    setError('');
    try {
      const res = await axiosClient.get('/courses');
      const all = Array.isArray(res.data)
        ? res.data
        : res.data.courses || res.data.data || [];

      const myId = user?._id || user?.id;
      const owned =
        user?.role === 'admin' || !myId
          ? all
          : all.filter((c) => {
              const ownerId =
                c.instructor?._id ||
                c.instructor ||
                c.teacher?._id ||
                c.teacher ||
                c.createdBy?._id ||
                c.createdBy;
              return String(ownerId) === String(myId);
            });

      const listToShow = owned.length > 0 ? owned : all;
      setCourses(listToShow);
      if (listToShow.length > 0) {
        setSelectedCourseId((prev) => prev || listToShow[0]._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Không tải được danh sách khóa học.'
      );
    } finally {
      setLoadingCourses(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchCourses();
    }
  }, [user, fetchCourses]);

  useEffect(() => {
    if (!selectedCourseId) {
      setAssignments([]);
      setSelectedAssignmentId('');
      return;
    }

    const fetchAssignments = async () => {
      try {
        const res = await axiosClient.get('/assignments', {
          params: { courseId: selectedCourseId, course: selectedCourseId },
        });
        const list = Array.isArray(res.data)
          ? res.data
          : res.data.assignments || res.data.data || [];
        setAssignments(list);
        setSelectedAssignmentId(list[0]?._id || '');
      } catch {
        setAssignments([]);
        setSelectedAssignmentId('');
      }
    };

    fetchAssignments();
  }, [selectedCourseId]);

  const fetchSubmissions = useCallback(async () => {
    if (!selectedAssignmentId) {
      setSubmissions([]);
      return;
    }
    setLoadingSubmissions(true);
    try {
      const res = await axiosClient.get('/submissions', {
        params: {
          assignmentId: selectedAssignmentId,
          assignment: selectedAssignmentId,
        },
      });
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.submissions || res.data.data || [];
      setSubmissions(list);

      const initialGrades = {};
      list.forEach((sub) => {
        initialGrades[sub._id] = {
          score: sub.score ?? sub.grade ?? '',
          feedback: sub.feedback ?? '',
        };
      });
      setGradeInputs(initialGrades);
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [selectedAssignmentId]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedCourseId || !newAssignment.title.trim()) return;
    setCreatingAssignment(true);
    setStatusMsg('');
    try {
      const res = await axiosClient.post('/assignments', {
        courseId: selectedCourseId,
        course: selectedCourseId,
        title: newAssignment.title.trim(),
        description: newAssignment.description.trim(),
        dueDate: newAssignment.dueDate || undefined,
      });
      const created = res.data.assignment || res.data;
      setAssignments((prev) => [...prev, created]);
      setSelectedAssignmentId(created._id);
      setNewAssignment({ title: '', description: '', dueDate: '' });
      setStatusMsg('Đã tạo bài tập mới!');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Tạo bài tập thất bại.');
    } finally {
      setCreatingAssignment(false);
    }
  };

  const handleGradeChange = (subId, field, value) => {
    setGradeInputs((prev) => ({
      ...prev,
      [subId]: {
        ...(prev[subId] || { score: '', feedback: '' }),
        [field]: value,
      },
    }));
  };

  const handleSaveGrade = async (subId) => {
    const input = gradeInputs[subId] || {};
    const scoreNum = Number(input.score);
    setStatusMsg('');
    try {
      const payload = {
        score: Number.isNaN(scoreNum) ? input.score : scoreNum,
        grade: Number.isNaN(scoreNum) ? input.score : scoreNum,
        feedback: (input.feedback || '').trim(),
      };
      try {
        await axiosClient.put(`/submissions/${subId}/grade`, payload);
      } catch {
        await axiosClient.put(`/submissions/${subId}`, payload);
      }
      setStatusMsg('Đã lưu điểm và nhận xét!');
      fetchSubmissions();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Chấm điểm thất bại.');
    }
  };

  return (
    <div style={{ maxWidth: 1120, margin: '24px auto', padding: '0 16px' }}>
      <h2>Giảng viên: Khóa học, Bài tập & Chấm điểm</h2>

      {statusMsg && (
        <div
          style={{
            marginBottom: 16,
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

      {error && (
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 6,
            backgroundColor: '#fef2f2',
            color: '#991b1b',
          }}
        >
          {error}
        </div>
      )}

      {loadingCourses ? (
        <p>Đang tải dữ liệu giảng dạy...</p>
      ) : courses.length === 0 ? (
        <p>Chưa có khóa học nào. Vào trang Khóa học để tạo khóa học mới.</p>
      ) : (
        <>
          {/* Chọn khóa học */}
          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: 20,
              padding: 14,
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              backgroundColor: '#fafafa',
            }}
          >
            <label style={{ fontWeight: 600 }}>Chọn khóa học:</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #ccc',
                minWidth: 260,
              }}
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>

            {selectedCourseId && (
              <Link
                to={`/courses/${selectedCourseId}`}
                style={{
                  padding: '8px 14px',
                  backgroundColor: '#111827',
                  color: '#fff',
                  textDecoration: 'none',
                  borderRadius: 6,
                  fontSize: 14,
                }}
              >
                Quản lý bài học & khóa học ↗
              </Link>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 20,
            }}
          >
            {/* Cột trái: Danh sách & tạo bài tập */}
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                padding: 18,
                backgroundColor: '#fff',
              }}
            >
              <h3 style={{ marginTop: 0 }}>Bài tập của khóa ({assignments.length})</h3>

              {assignments.length === 0 ? (
                <p style={{ color: '#6b7280', fontSize: 14 }}>
                  Chưa có bài tập nào.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: 8, marginBottom: 18 }}>
                  {assignments.map((asm) => {
                    const active = asm._id === selectedAssignmentId;
                    return (
                      <button
                        key={asm._id}
                        type="button"
                        onClick={() => setSelectedAssignmentId(asm._id)}
                        style={{
                          textAlign: 'left',
                          padding: 10,
                          borderRadius: 6,
                          border: active
                            ? '2px solid #1d4ed8'
                            : '1px solid #e5e7eb',
                          backgroundColor: active ? '#eff6ff' : '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{asm.title}</div>
                        {asm.dueDate && (
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            Hạn: {new Date(asm.dueDate).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <form
                onSubmit={handleCreateAssignment}
                style={{
                  paddingTop: 14,
                  borderTop: '1px dashed #d1d5db',
                  display: 'grid',
                  gap: 8,
                }}
              >
                <h4 style={{ margin: '0 0 4px' }}>+ Tạo bài tập mới</h4>
                <input
                  type="text"
                  placeholder="Tiêu đề bài tập *"
                  value={newAssignment.title}
                  onChange={(e) =>
                    setNewAssignment((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  required
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                />
                <textarea
                  rows={2}
                  placeholder="Mô tả / đề bài..."
                  value={newAssignment.description}
                  onChange={(e) =>
                    setNewAssignment((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                />
                <input
                  type="date"
                  value={newAssignment.dueDate}
                  onChange={(e) =>
                    setNewAssignment((prev) => ({
                      ...prev,
                      dueDate: e.target.value,
                    }))
                  }
                  style={{ padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                />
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
                    fontWeight: 600,
                  }}
                >
                  {creatingAssignment ? 'Đang tạo...' : 'Tạo bài tập'}
                </button>
              </form>
            </div>

            {/* Cột phải: Bài nộp & chấm điểm */}
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                padding: 18,
                backgroundColor: '#fff',
              }}
            >
              <h3 style={{ marginTop: 0 }}>
                Bài nộp của học viên ({submissions.length})
              </h3>

              {!selectedAssignmentId ? (
                <p style={{ color: '#6b7280', fontSize: 14 }}>
                  Chọn một bài tập bên trái để xem bài nộp.
                </p>
              ) : loadingSubmissions ? (
                <p>Đang tải bài nộp...</p>
              ) : submissions.length === 0 ? (
                <p style={{ color: '#6b7280', fontSize: 14 }}>
                  Chưa có học viên nào nộp bài tập này.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {submissions.map((sub) => {
                    const studentName =
                      sub.student?.name ||
                      sub.user?.name ||
                      sub.studentName ||
                      'Học viên';
                    const answer =
                      sub.content || sub.submissionUrl || sub.answer || '';
                    const gInput = gradeInputs[sub._id] || {
                      score: '',
                      feedback: '',
                    };

                    return (
                      <div
                        key={sub._id}
                        style={{
                          border: '1px solid #e5e7eb',
                          borderRadius: 6,
                          padding: 12,
                          backgroundColor: '#fafafa',
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{studentName}</div>
                        <div
                          style={{
                            margin: '6px 0 10px',
                            padding: 8,
                            backgroundColor: '#fff',
                            borderRadius: 4,
                            border: '1px solid #eee',
                            fontSize: 14,
                            wordBreak: 'break-word',
                          }}
                        >
                          {answer || '(Không có nội dung)'}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            gap: 8,
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}
                        >
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={100}
                            placeholder="Điểm"
                            value={gInput.score}
                            onChange={(e) =>
                              handleGradeChange(sub._id, 'score', e.target.value)
                            }
                            style={{
                              width: 80,
                              padding: 6,
                              borderRadius: 4,
                              border: '1px solid #ccc',
                            }}
                          />
                          <input
                            type="text"
                            placeholder="Nhận xét..."
                            value={gInput.feedback}
                            onChange={(e) =>
                              handleGradeChange(
                                sub._id,
                                'feedback',
                                e.target.value
                              )
                            }
                            style={{
                              flex: '1 1 160px',
                              padding: 6,
                              borderRadius: 4,
                              border: '1px solid #ccc',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveGrade(sub._id)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: '#16a34a',
                              color: '#fff',
                              border: 'none',
                              borderRadius: 4,
                              cursor: 'pointer',
                              fontWeight: 600,
                            }}
                          >
                            Chấm điểm
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}