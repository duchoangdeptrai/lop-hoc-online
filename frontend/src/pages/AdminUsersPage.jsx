import { useEffect, useState, useCallback } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const isUserLocked = (u) =>
    Boolean(u?.isLocked) ||
    String(u?.status || '').toLowerCase() === 'locked' ||
    u?.isActive === false;

  const fetchUsers = useCallback(async () => {
    try {
      const res = await axiosClient.get('/admin/users');
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.users || res.data.data || [];
      setUsers(list);
    } catch {
      try {
        const res2 = await axiosClient.get('/users');
        const list2 = Array.isArray(res2.data)
          ? res2.data
          : res2.data.users || res2.data.data || [];
        setUsers(list2);
      } catch (err2) {
        setError(
          err2.response?.data?.message || 'Không tải được danh sách người dùng.'
        );
      }
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await axiosClient.get('/categories');
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.categories || res.data.data || [];
      setCategories(list);
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    await Promise.all([fetchUsers(), fetchCategories()]);
    setLoading(false);
  }, [fetchUsers, fetchCategories]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setStatusMsg('');
    try {
      await axiosClient.post('/categories', {
        name: newCategoryName.trim(),
        title: newCategoryName.trim(),
        description: newCategoryDesc.trim(),
      });
      setNewCategoryName('');
      setNewCategoryDesc('');
      setStatusMsg('Đã thêm danh mục mới!');
      fetchCategories();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Thêm danh mục thất bại.');
    }
  };

  const handleDeleteCategory = async (catId) => {
    setStatusMsg('');
    try {
      await axiosClient.delete(`/categories/${catId}`);
      setStatusMsg('Đã xóa danh mục.');
      fetchCategories();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Xóa danh mục thất bại.');
    }
  };

  const handleChangeRole = async (userId, role) => {
    setStatusMsg('');
    try {
      try {
        await axiosClient.put(`/admin/users/${userId}/role`, { role });
      } catch {
        await axiosClient.put(`/admin/users/${userId}`, { role });
      }
      setStatusMsg('Đã cập nhật vai trò người dùng.');
      fetchUsers();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Đổi vai trò thất bại.');
    }
  };

  const handleToggleLockUser = async (targetUser) => {
    const locked = isUserLocked(targetUser);
    const nextLocked = !locked;
    const label = targetUser.fullName || targetUser.name || targetUser.email;

    setBusyUserId(targetUser._id);
    setStatusMsg('');
    try {
      const payload = {
        isLocked: nextLocked,
        status: nextLocked ? 'locked' : 'active',
        isActive: !nextLocked,
      };

      let res;
      try {
        res = await axiosClient.patch(`/admin/users/${targetUser._id}/lock`, payload);
      } catch {
        try {
          res = await axiosClient.patch(`/users/${targetUser._id}/toggle-lock`, payload);
        } catch {
          res = await axiosClient.put(`/admin/users/${targetUser._id}`, payload);
        }
      }

      const updated = res?.data?.user || {};
      setUsers((prev) =>
        prev.map((item) =>
          item._id === targetUser._id
            ? {
                ...item,
                ...updated,
                isLocked: nextLocked,
                status: nextLocked ? 'locked' : 'active',
                isActive: !nextLocked,
              }
            : item
        )
      );
      setStatusMsg(
        nextLocked
          ? `Đã khóa tài khoản "${label}".`
          : `Đã mở khóa tài khoản "${label}".`
      );
    } catch (err) {
      setStatusMsg(
        err.response?.data?.message ||
          (nextLocked ? 'Khóa tài khoản thất bại.' : 'Mở khóa tài khoản thất bại.')
      );
    } finally {
      setBusyUserId('');
    }
  };

  const handleDeleteUser = async (userId) => {
    setStatusMsg('');
    try {
      await axiosClient.delete(`/admin/users/${userId}`);
      setStatusMsg('Đã xóa người dùng.');
      fetchUsers();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Xóa người dùng thất bại.');
    }
  };

  return (
    <div style={{ maxWidth: 1120, margin: '24px auto', padding: '0 16px' }}>
      <h2>Admin: Quản lý người dùng & Danh mục</h2>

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

      {loading ? (
        <p>Đang tải dữ liệu quản trị...</p>
      ) : (
        <>
          {/* Quản lý Danh mục */}
          <div
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 18,
              backgroundColor: '#fff',
              marginBottom: 24,
            }}
          >
            <h3 style={{ marginTop: 0 }}>Danh mục khóa học ({categories.length})</h3>

            <form
              onSubmit={handleAddCategory}
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <input
                type="text"
                placeholder="Tên danh mục mới *"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                required
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid #ccc',
                  minWidth: 200,
                }}
              />
              <input
                type="text"
                placeholder="Mô tả (tùy chọn)"
                value={newCategoryDesc}
                onChange={(e) => setNewCategoryDesc(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid #ccc',
                  flex: '1 1 220px',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#1d4ed8',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                + Thêm danh mục
              </button>
            </form>

            {categories.length === 0 ? (
              <p style={{ color: '#6b7280', margin: 0 }}>Chưa có danh mục nào.</p>
            ) : (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {categories.map((cat) => (
                  <div
                    key={cat._id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 12px',
                      borderRadius: 20,
                      border: '1px solid #d1d5db',
                      backgroundColor: '#f9fafb',
                      fontSize: 14,
                    }}
                  >
                    <span>{cat.name || cat.title}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat._id)}
                      title="Xóa danh mục"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#dc2626',
                        cursor: 'pointer',
                        fontWeight: 700,
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quản lý Người dùng */}
          <div
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 18,
              backgroundColor: '#fff',
            }}
          >
            <h3 style={{ marginTop: 0 }}>Danh sách người dùng ({users.length})</h3>

            {users.length === 0 ? (
              <p style={{ color: '#6b7280', margin: 0 }}>
                Không có người dùng nào để hiển thị.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: 14,
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#f9fafb',
                        borderBottom: '1px solid #e5e7eb',
                        textAlign: 'left',
                      }}
                    >
                      <th style={{ padding: 10 }}>Họ tên</th>
                      <th style={{ padding: 10 }}>Email</th>
                      <th style={{ padding: 10 }}>Vai trò</th>
                      <th style={{ padding: 10 }}>Trạng thái</th>
                      <th style={{ padding: 10 }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const isSelf =
                        String(u._id) ===
                        String(currentUser?._id || currentUser?.id);
                      const locked = isUserLocked(u);
                      const isBusy = busyUserId === u._id;

                      return (
                        <tr
                          key={u._id}
                          style={{ borderBottom: '1px solid #f3f4f6' }}
                        >
                          <td style={{ padding: 10, fontWeight: 500 }}>
                            {u.fullName || u.name}
                          </td>
                          <td style={{ padding: 10 }}>{u.email}</td>
                          <td style={{ padding: 10 }}>
                            <select
                              value={u.role || 'student'}
                              disabled={isSelf}
                              onChange={(e) =>
                                handleChangeRole(u._id, e.target.value)
                              }
                              style={{
                                padding: '5px 8px',
                                borderRadius: 4,
                                border: '1px solid #ccc',
                              }}
                            >
                              <option value="student">student</option>
                              <option value="teacher">teacher</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                          <td style={{ padding: 10 }}>
                            <span
                              style={{
                                padding: '3px 8px',
                                borderRadius: 999,
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: locked ? '#fee2e2' : '#dcfce7',
                                color: locked ? '#991b1b' : '#166534',
                              }}
                            >
                              {locked ? 'Đã khóa' : 'Hoạt động'}
                            </span>
                          </td>
                          <td style={{ padding: 10 }}>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                disabled={isSelf || isBusy}
                                onClick={() => handleToggleLockUser(u)}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: 4,
                                  border: 'none',
                                  backgroundColor: isSelf
                                    ? '#e5e7eb'
                                    : locked
                                    ? '#16a34a'
                                    : '#d97706',
                                  color: isSelf ? '#6b7280' : '#fff',
                                  cursor:
                                    isSelf || isBusy ? 'not-allowed' : 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                {isBusy
                                  ? 'Đang xử lý...'
                                  : locked
                                  ? 'Mở khóa tài khoản'
                                  : 'Khóa tài khoản'}
                              </button>

                              <button
                                type="button"
                                disabled={isSelf || isBusy}
                                onClick={() => handleDeleteUser(u._id)}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: 4,
                                  border: 'none',
                                  backgroundColor: isSelf ? '#e5e7eb' : '#dc2626',
                                  color: isSelf ? '#6b7280' : '#fff',
                                  cursor:
                                    isSelf || isBusy ? 'not-allowed' : 'pointer',
                                }}
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}