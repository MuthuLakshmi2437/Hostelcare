import { useState, useEffect } from 'react';
import { Search, UserPlus, Edit2, UserX, UserCheck, X, Loader2 } from 'lucide-react';
import Layout from '../../components/Layout';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState({ name: '', username: '', dob: '', department: '', year: 'Year 3', plf_number: '' });
  const [submitting, setSubmitting] = useState(false);

  // Confirm deactivate/reactivate modal
  const [confirmStudent, setConfirmStudent] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/students', { params });
      setStudents(res.data.students);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchStudents, 200);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  const openAdd = () => {
    setEditingStudent(null);
    setForm({ name: '', username: '', dob: '', department: '', year: 'Year 3', plf_number: '' });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditingStudent(s);
    setForm({ name: s.name, username: s.username, dob: '', department: s.department || '', year: s.year || 'Year 3', plf_number: s.plf_number || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingStudent) {
        await api.put(`/students/${editingStudent.id}`, {
          name: form.name,
          department: form.department,
          year: form.year,
          plf_number: form.plf_number,
        });
        addToast('Student updated', 'success');
      } else {
        await api.post('/students', form);
        addToast('Student added successfully', 'success');
      }
      setModalOpen(false);
      fetchStudents();
    } catch (err) {
      addToast(err.response?.data?.message || 'Operation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!confirmStudent) return;
    setSubmitting(true);
    try {
      const nextActive = !confirmStudent.is_active;
      await api.patch(`/students/${confirmStudent.id}/status`, { is_active: nextActive });
      addToast(`Student ${nextActive ? 'reactivated' : 'deactivated'}`, 'success');
      setConfirmStudent(null);
      fetchStudents();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="Students" breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Students' }]}>
      <div className="surface-card rounded-2xl p-4 mb-6 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll number, PLF, department..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          >
            <option value="">All Students</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
        >
          <UserPlus className="w-4 h-4" />
          Add Student
        </button>
      </div>

      <div className="surface-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} /></div>
        ) : students.length === 0 ? (
          <EmptyState title="No students found" description="Try adjusting your search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">Name</th>
                  <th className="px-6 py-3 font-semibold">Roll Number</th>
                  <th className="px-6 py-3 font-semibold">Department</th>
                  <th className="px-6 py-3 font-semibold">Year</th>
                  <th className="px-6 py-3 font-semibold">PLF Number</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-subtle)]/50 transition">
                    <td className="px-6 py-3.5 font-bold text-[var(--text-strong)]">{s.name}</td>
                    <td className="px-6 py-3.5 font-mono text-xs">{s.username}</td>
                    <td className="px-6 py-3.5 text-xs">{s.department}</td>
                    <td className="px-6 py-3.5 text-xs">{s.year}</td>
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">{s.plf_number}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        s.is_active
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      <button
                        onClick={() => openEdit(s)}
                        title="Edit"
                        className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setConfirmStudent(s)}
                        title={s.is_active ? 'Deactivate' : 'Reactivate'}
                        className={`p-1.5 rounded-lg ${
                          s.is_active
                            ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'
                            : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                        }`}
                      >
                        {s.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="surface-card rounded-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[var(--text-strong)]">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-[var(--text-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                />
              </div>
              {!editingStudent && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Roll Number (User ID) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 727624BIT199"
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Date of Birth (DDMMYYYY) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 15082006"
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">Department *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech Information Technology"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Year *</label>
                  <select
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  >
                    <option value="Year 1">Year 1</option>
                    <option value="Year 2">Year 2</option>
                    <option value="Year 3">Year 3</option>
                    <option value="Year 4">Year 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">PLF Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 24CG199"
                    value={form.plf_number}
                    onChange={(e) => setForm({ ...form, plf_number: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingStudent ? 'Save Changes' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate / Reactivate Confirmation Modal */}
      {confirmStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="surface-card rounded-2xl max-w-sm w-full p-6 animate-scale-in">
            <h3 className="text-base font-bold text-[var(--text-strong)]">
              {confirmStudent.is_active ? 'Deactivate Student?' : 'Reactivate Student?'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              {confirmStudent.is_active
                ? `${confirmStudent.name} (${confirmStudent.username}) will no longer be able to log in or raise complaints. Their past complaint history will be preserved.`
                : `${confirmStudent.name} (${confirmStudent.username}) will be able to log in again.`}
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setConfirmStudent(null)} className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleToggleStatus}
                disabled={submitting}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold ${
                  confirmStudent.is_active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {confirmStudent.is_active ? 'Deactivate' : 'Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
