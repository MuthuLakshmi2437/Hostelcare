import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Wrench, Truck, CheckSquare } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { CardSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';

export default function StaffDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints')
      .then((res) => setComplaints(res.data.complaints))
      .finally(() => setLoading(false));
  }, []);

  const assigned = complaints.filter((c) => c.status === 'Assigned').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const forwarded = complaints.filter((c) => c.status === 'Forwarded to Vendor').length;
  const completed = complaints.filter((c) => ['Work Completed', 'Resolved', 'Confirmed'].includes(c.status)).length;

  const stats = [
    { label: 'Assigned', value: assigned, icon: ClipboardList, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/40', strip: 'bg-orange-500' },
    { label: 'In Progress', value: inProgress, icon: Wrench, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/40', strip: 'bg-blue-600' },
    { label: 'Forwarded to Vendor', value: forwarded, icon: Truck, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/40', strip: 'bg-purple-600' },
    { label: 'Completed', value: completed, icon: CheckSquare, color: 'text-cyan-600 bg-cyan-100 dark:bg-cyan-900/40', strip: 'bg-cyan-600' },
  ];

  return (
    <Layout title="Staff Dashboard" breadcrumbs={[{ label: 'Dashboard' }]}>
      <div
        style={{ background: 'var(--hero-gradient)' }}
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-lg mb-6"
      >
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2">
            Maintenance Portal
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold">
            Welcome, {user?.name} (Maintenance Staff) 👋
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
              <div key={s.label} className="surface-card surface-card-hover rounded-xl overflow-hidden">
                <div className={`h-1 ${s.strip}`} />
                <div className="p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">{s.label}</p>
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

      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-strong)]">Assigned Tasks (High Priority First)</h3>
          <button
            onClick={() => navigate('/staff/complaints')}
            className="text-xs font-semibold text-[var(--primary-600)] hover:underline"
          >
            View all
          </button>
        </div>

        {loading ? (
          <div className="p-5"><TableSkeleton rows={4} /></div>
        ) : complaints.length === 0 ? (
          <EmptyState title="No assigned complaints" description="You have no complaints assigned to you right now." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">ID</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold">Location</th>
                  <th className="px-6 py-3 font-semibold">Priority</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.slice(0, 8).map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/staff/complaints/${c.id}`)}
                    className="hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">{c.complaint_code}</td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-strong)]">{c.category_name}</td>
                    <td className="px-6 py-3.5 text-xs text-[var(--text-muted)]">Block {c.block} • {c.room_no}</td>
                    <td className="px-6 py-3.5"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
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
