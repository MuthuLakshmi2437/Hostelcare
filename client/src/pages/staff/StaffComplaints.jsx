import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import api from '../../api/axios';

export default function StaffComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    const params = statusFilter ? { status: statusFilter } : {};
    api.get('/complaints', { params })
      .then((res) => setComplaints(res.data.complaints))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <Layout
      title="My Assigned Complaints"
      breadcrumbs={[{ label: 'Dashboard', to: '/staff' }, { label: 'My Assigned' }]}
    >
      <div className="surface-card rounded-2xl p-4 mb-6 flex justify-between items-center">
        <span className="text-sm font-semibold text-[var(--text-strong)]">Filter by Status</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)]"
        >
          <option value="">All Assigned</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Forwarded to Vendor">Forwarded to Vendor</option>
          <option value="Work Completed">Work Completed</option>
          <option value="Resolved">Resolved</option>
          <option value="Confirmed">Confirmed</option>
        </select>
      </div>

      <div className="surface-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} /></div>
        ) : complaints.length === 0 ? (
          <EmptyState title="No complaints found" description="No assigned complaints match this filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">ID</th>
                  <th className="px-6 py-3 font-semibold">Student</th>
                  <th className="px-6 py-3 font-semibold">Category</th>
                  <th className="px-6 py-3 font-semibold">Location</th>
                  <th className="px-6 py-3 font-semibold">Priority</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/staff/complaints/${c.id}`)}
                    className="hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">{c.complaint_code}</td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-strong)]">{c.student_name}</td>
                    <td className="px-6 py-3.5">{c.category_name}</td>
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
