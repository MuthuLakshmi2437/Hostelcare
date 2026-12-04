import { useState, useEffect } from 'react';
import { Plus, Power, UserPlus, Edit2, Trash2, X, Loader2 } from 'lucide-react';
import Layout from '../../components/Layout';
import { AvailabilityBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function ManageCategoriesStaff() {
  const [categories, setCategories] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  // Category form
  const [catName, setCatName] = useState('');
  const [catHandledBy, setCatHandledBy] = useState('staff');

  // Add Staff form
  const [staffName, setStaffName] = useState('');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffCatIds, setStaffCatIds] = useState([]);

  // Edit Staff modal
  const [editStaff, setEditStaff] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCatIds, setEditCatIds] = useState([]);

  // Confirm Deactivate/Reactivate Staff modal
  const [confirmStaff, setConfirmStaff] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = async () => {
    try {
      const [cRes, sRes] = await Promise.all([api.get('/categories?all=true'), api.get('/staff')]);
      setCategories(cRes.data.categories);
      setStaffList(sRes.data.staff);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const staffCategoriesOnly = categories.filter((c) => c.handled_by === 'staff' && c.is_active);

  const toggleIdInList = (list, setList, id) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', { name: catName, handled_by: catHandledBy });
      addToast('Category added', 'success');
      setCatName('');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add category', 'error');
    }
  };

  const toggleCategory = async (cat) => {
    try {
      await api.put(`/categories/${cat.id}`, { is_active: !cat.is_active });
      addToast(`Category ${cat.is_active ? 'disabled' : 'enabled'}`, 'success');
      fetchAll();
    } catch {
      addToast('Failed to update category', 'error');
    }
  };

  const deleteCategory = async (cat) => {
    try {
      const res = await api.delete(`/categories/${cat.id}`);
      addToast(res.data.message, 'info');
      fetchAll();
    } catch {
      addToast('Failed to delete category', 'error');
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/staff', {
        name: staffName,
        username: staffUsername,
        password: staffPassword,
        category_ids: staffCatIds,
      });
      addToast('Staff account created', 'success');
      setStaffName('');
      setStaffUsername('');
      setStaffPassword('');
      setStaffCatIds([]);
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create staff', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditStaff = (s) => {
    setEditStaff(s);
    setEditName(s.name);
    setEditPassword('');
    setEditCatIds(s.categories?.map((c) => c.id) || []);
  };

  const handleSaveEditStaff = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/staff/${editStaff.id}`, {
        name: editName,
        password: editPassword || undefined,
        category_ids: editCatIds,
      });
      addToast('Staff updated', 'success');
      setEditStaff(null);
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update staff', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailability = async (s) => {
    try {
      await api.patch(`/staff/${s.id}/availability`, { is_available: !s.is_available });
      addToast(`${s.name} marked ${!s.is_available ? 'Available' : 'On Leave'}`, 'success');
      fetchAll();
    } catch {
      addToast('Failed to update availability', 'error');
    }
  };

  const handleConfirmStaffStatus = async () => {
    if (!confirmStaff) return;
    setSubmitting(true);
    try {
      await api.put(`/staff/${confirmStaff.id}`, { is_active: !confirmStaff.is_active });
      addToast(`Staff account ${confirmStaff.is_active ? 'deactivated' : 'reactivated'}`, 'success');
      setConfirmStaff(null);
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update staff status', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="Categories & Staff" breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Categories & Staff' }]}>
      {loading ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Categories */}
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <h2 className="text-lg font-bold text-[var(--text-strong)]">Complaint Categories</h2>
              <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  placeholder="New category name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="flex-1 min-w-[160px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                />
                <select
                  value={catHandledBy}
                  onChange={(e) => setCatHandledBy(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin (Security)</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </form>

              <div className="divide-y divide-[var(--border)]">
                {categories.map((cat) => {
                  const mappedStaff = staffList.filter((s) => s.is_active && s.categories?.some((c) => c.id === cat.id));
                  return (
                    <div key={cat.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className={`text-sm font-semibold ${cat.is_active ? 'text-[var(--text-strong)]' : 'line-through text-[var(--text-muted)]'}`}>
                          {cat.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {cat.handled_by === 'admin'
                            ? 'Handled by: Warden / Deputy Warden only'
                            : mappedStaff.length > 0
                            ? `Staff: ${mappedStaff.map((s) => s.name).join(', ')}`
                            : 'No staff mapped'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleCategory(cat)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                            cat.is_active
                              ? 'border-amber-300 text-amber-700 hover:bg-amber-50'
                              : 'border-green-300 text-green-700 hover:bg-green-50'
                          }`}
                        >
                          {cat.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => deleteCategory(cat)}
                          title="Delete (or disable if in use)"
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Maintenance Staff */}
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <h2 className="text-lg font-bold text-[var(--text-strong)]">Maintenance Staff</h2>
              <form onSubmit={handleAddStaff} className="space-y-3 p-4 rounded-xl bg-[var(--bg-subtle)]/60 border border-[var(--border)]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Username (e.g. staff04)"
                    value={staffUsername}
                    onChange={(e) => setStaffUsername(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Temp Password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[var(--text-muted)] block mb-1.5">Specializations:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {staffCategoriesOnly.map((cat) => (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => toggleIdInList(staffCatIds, setStaffCatIds, cat.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                          staffCatIds.includes(cat.id)
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-[var(--bg-page)] text-[var(--text-body)] border-[var(--border)]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <UserPlus className="w-4 h-4" /> Add Staff
                </button>
              </form>

              <div className="divide-y divide-[var(--border)]">
                {staffList.map((s) => (
                  <div key={s.id} className="py-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-bold ${s.is_active ? 'text-[var(--text-strong)]' : 'line-through text-[var(--text-muted)]'}`}>
                            {s.name}
                          </p>
                          <AvailabilityBadge status={s.availability_status} />
                          {!s.is_active && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">Inactive</span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          ID: {s.username} • Open complaints: {s.open_count}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleAvailability(s)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border)] hover:bg-[var(--bg-subtle)]"
                        >
                          {s.is_available ? 'Mark On Leave' : 'Mark Available'}
                        </button>
                        <button
                          onClick={() => openEditStaff(s)}
                          title="Edit Staff & Categories"
                          className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setConfirmStaff(s)}
                          title={s.is_active ? 'Deactivate' : 'Reactivate'}
                          className={`p-1.5 rounded-lg ${s.is_active ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {s.categories?.length > 0 ? (
                        s.categories.map((c) => (
                          <span key={c.id} className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-subtle)] text-[var(--primary-600)]">
                            {c.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">No categories assigned</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {editStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="surface-card rounded-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[var(--text-strong)]">Edit Staff: {editStaff.username}</h3>
              <button onClick={() => setEditStaff(null)} className="p-1 text-[var(--text-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditStaff} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Reset Password (optional, min 6 chars)</label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="Leave blank to keep current"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Assigned Categories</label>
                <div className="flex flex-wrap gap-1.5">
                  {staffCategoriesOnly.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => toggleIdInList(editCatIds, setEditCatIds, cat.id)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                        editCatIds.includes(cat.id)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-[var(--bg-page)] text-[var(--text-body)] border-[var(--border)]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditStaff(null)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate / Reactivate Staff Modal */}
      {confirmStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="surface-card rounded-2xl max-w-sm w-full p-6 animate-scale-in">
            <h3 className="text-base font-bold text-[var(--text-strong)]">
              {confirmStaff.is_active ? 'Deactivate Staff?' : 'Reactivate Staff?'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              {confirmStaff.is_active
                ? `${confirmStaff.name} will no longer be able to log in or receive new assignments.`
                : `${confirmStaff.name} will be able to log in and receive assignments again.`}
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setConfirmStaff(null)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleConfirmStaffStatus}
                disabled={submitting}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold ${
                  confirmStaff.is_active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {confirmStaff.is_active ? 'Deactivate' : 'Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
