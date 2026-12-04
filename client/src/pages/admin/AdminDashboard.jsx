import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, AlertTriangle, CheckSquare, UserCheck, RotateCcw, CheckCircle2 } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge, EscalatedBadge } from '../../components/Badges';
import { CardSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [vendorPendingCount, setVendorPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/complaints'),
      api.get('/complaints', { params: { queue: 'vendor-approvals' } }),
    ])
      .then(([allRes, vRes]) => {
        setComplaints(allRes.data.complaints);
        setVendorPendingCount(vRes.data.complaints.length);
      })
      .finally(() => setLoading(false));
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);
  const stats = [
    { label: 'Total Complaints', value: complaints.length, icon: ClipboardList, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/40', to: '/admin/complaints' },
    { label: 'Pending / Unassigned', value: complaints.filter((c) => c.status === 'Pending' && c.handled_by === 'staff').length, icon: Clock, color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/40', to: '/admin/pending' },
    { label: 'Escalated', value: complaints.filter((c) => c.escalation_level > 0 && c.status === 'Pending').length, icon: AlertTriangle, color: 'text-red-600 bg-red-100 dark:bg-red-900/40', to: '/admin/pending' },
    { label: 'Awaiting Verification', value: complaints.filter((c) => c.status === 'Work Completed').length, icon: CheckSquare, color: 'text-cyan-600 bg-cyan-100 dark:bg-cyan-900/40', to: '/admin/verification' },
    { label: 'Vendor Approvals', value: vendorPendingCount, icon: UserCheck, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/40', to: '/admin/vendor-approvals' },
    { label: 'Reopened', value: complaints.filter((c) => c.status === 'Reopened').length, icon: RotateCcw, color: 'text-rose-600 bg-rose-100 dark:bg-rose-900/40', to: '/admin/reopened' },
    { label: 'Resolved Today', value: complaints.filter((c) => c.resolved_at && c.resolved_at.startsWith(todayStr)).length, icon: CheckCircle2, color: 'text-green-600 bg-green-100 dark:bg-green-900/40', to: '/admin/complaints' },
  ];

  return (
    <Layout title="Admin Dashboard" breadcrumbs={[{ label: 'Dashboard' }]}>
      <div
        style={{ background: 'var(--hero-gradient)' }}
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg mb-6"
      >
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2">
            Administration • {user?.designation}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Welcome, {user?.name} ({user?.designation}) 👋
          </h2>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.label}
                onClick={() => navigate(s.to)}
                className="surface-card surface-card-hover rounded-xl p-5 flex items-center justify-between text-left"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">{s.label}</p>
                  <p className="text-3xl font-extrabold text-[var(--text-strong)] mt-1">{s.value}</p>
                </div>
                <div className={`w-11 h-11 rounded-full flex items-center justify-center ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-strong)]">Latest Complaints</h3>
          <button
            onClick={() => navigate('/admin/complaints')}
            className="text-xs font-semibold text-[var(--primary-600)] hover:underline"
          >
            View all
          </button>
        </div>

        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">ID</th>
                  <th className="px-6 py-3 font-semibold">Student</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold">Priority</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.slice(0, 8).map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/admin/complaints/${c.id}`)}
                    className="hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">
                      <div className="flex items-center gap-2">
                        {c.complaint_code}
                        <EscalatedBadge level={c.status === 'Pending' ? c.escalation_level : 0} />
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-strong)]">{c.student_name}</td>
                    <td className="px-6 py-3.5">{c.category_name}</td>
                    <td className="px-6 py-3.5"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-6 py-3.5 text-xs text-[var(--text-muted)]">
                      {c.assigned_staff_name || c.claimed_by_admin_name || 'Unassigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
