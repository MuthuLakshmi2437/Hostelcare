import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, Wrench, CheckCircle2, PlusCircle, Bell, ArrowRight } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { CardSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/complaints'), api.get('/notifications')])
      .then(([cRes, nRes]) => {
        setComplaints(cRes.data.complaints);
        setUnreadCount(nRes.data.unreadCount);
      })
      .finally(() => setLoading(false));
  }, []);

  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const inProgress = complaints.filter((c) => ['Assigned', 'In Progress'].includes(c.status)).length;
  const resolved = complaints.filter((c) => ['Resolved', 'Confirmed'].includes(c.status)).length;

  const stats = [
    { label: 'Total Complaints', value: total, icon: ClipboardList, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/40', strip: 'bg-indigo-600' },
    { label: 'Pending', value: pending, icon: Clock, color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/40', strip: 'bg-amber-500' },
    { label: 'In Progress', value: inProgress, icon: Wrench, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/40', strip: 'bg-blue-600' },
    { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-green-600 bg-green-100 dark:bg-green-900/40', strip: 'bg-green-600' },
  ];

  const todayStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <Layout title="Student Dashboard" breadcrumbs={[{ label: 'Dashboard' }]}>
      {/* Hero Banner */}
      <div
        style={{ background: 'var(--hero-gradient)' }}
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg mb-6"
      >
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
        <div className="absolute right-16 -bottom-12 w-32 h-32 rounded-full bg-teal-300/15" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-xs mb-2">
              Student Portal • {todayStr}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {user?.name} 👋
            </h2>
          </div>
          <button
            onClick={() => navigate('/student/raise')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 font-semibold text-sm shadow-md hover:bg-indigo-50 transition shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Raise New Complaint
          </button>
        </div>
      </div>

      {/* Profile Card (Exact fields, no block/room) */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 mb-6">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4">
          Student Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div className="flex items-center justify-between sm:justify-start sm:gap-4 border-b border-[var(--border)] pb-2 sm:border-0 sm:pb-0">
            <span className="text-[var(--text-muted)] font-medium w-28">Roll Number</span>
            <span className="font-bold text-[var(--text-strong)]">: {user?.username}</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start sm:gap-4 border-b border-[var(--border)] pb-2 sm:border-0 sm:pb-0">
            <span className="text-[var(--text-muted)] font-medium w-28">Department</span>
            <span className="font-semibold text-[var(--text-strong)]">: {user?.department}</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start sm:gap-4 border-b border-[var(--border)] pb-2 sm:border-0 sm:pb-0">
            <span className="text-[var(--text-muted)] font-medium w-28">Year</span>
            <span className="font-semibold text-[var(--text-strong)]">: 3rd Year</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start sm:gap-4">
            <span className="text-[var(--text-muted)] font-medium w-28">PLF Number</span>
            <span className="font-bold text-[var(--primary-600)]">: {user?.plf_number}</span>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="surface-card surface-card-hover rounded-xl overflow-hidden">
                <div className={`h-1 ${s.strip}`} />
                <div className="p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      {s.label}
                    </p>
                    <p className="text-3xl font-extrabold text-[var(--text-strong)] mt-1">{s.value}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center ${s.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <button
          onClick={() => navigate('/student/raise')}
          className="surface-card surface-card-hover rounded-xl p-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-strong)]">Raise New Complaint</p>
              <p className="text-xs text-[var(--text-muted)]">Report room or facility issue</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
        </button>

        <button
          onClick={() => navigate('/student/complaints')}
          className="surface-card surface-card-hover rounded-xl p-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-strong)]">My Complaints</p>
              <p className="text-xs text-[var(--text-muted)]">Track status &amp; confirm</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
        </button>

        <button
          onClick={() => navigate('/student/notifications')}
          className="surface-card surface-card-hover rounded-xl p-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-strong)]">Notifications</p>
              <p className="text-xs text-[var(--text-muted)]">{unreadCount} unread updates</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
        </button>
      </div>

      {/* Recent Complaints Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-strong)]">Recent Complaints</h3>
          <button
            onClick={() => navigate('/student/complaints')}
            className="text-xs font-semibold text-[var(--primary-600)] hover:underline"
          >
            View all
          </button>
        </div>

        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={4} />
          </div>
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints yet"
            description="Have an issue in your room or hostel? Raise your first complaint."
            action={
              <button
                onClick={() => navigate('/student/raise')}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
              >
                Raise Complaint
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">ID</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold">Priority</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.slice(0, 5).map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/student/complaints/${c.id}`)}
                    className="hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">{c.complaint_code}</td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-strong)]">{c.category_name}</td>
                    <td className="px-6 py-3.5">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[var(--text-muted)]">
                      {new Date(c.created_at.replace(' ', 'T') + 'Z').toLocaleDateString()}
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
