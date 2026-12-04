import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge, EscalatedBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import api from '../../api/axios';

export default function AdminComplaints({ queue = '', title = 'All Complaints' }) {
  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.get('/categories?all=true'), api.get('/staff')]).then(([cRes, sRes]) => {
      setCategories(cRes.data.categories);
      setStaffList(sRes.data.staff);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (queue) params.queue = queue;
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (catFilter) params.category_id = catFilter;
    if (priorityFilter) params.priority = priorityFilter;
    if (staffFilter) params.staff_id = staffFilter;

    const t = setTimeout(() => {
      api.get('/complaints', { params })
        .then((res) => setComplaints(res.data.complaints))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [queue, search, statusFilter, catFilter, priorityFilter, staffFilter]);

  return (
    <Layout title={title} breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: title }]}>
      <div className="surface-card rounded-2xl p-4 mb-6 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, student, room, description..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          />
        </div>
        {!queue && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Forwarded to Vendor">Forwarded to Vendor</option>
            <option value="Work Completed">Work Completed</option>
            <option value="Under Review">Under Review</option>
            <option value="Action Taken">Action Taken</option>
            <option value="Resolved">Resolved</option>
            <option value="Reopened">Reopened</option>
            <option value="Confirmed">Confirmed</option>
          </select>
        )}
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Staff</option>
          {staffList.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="surface-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} /></div>
        ) : complaints.length === 0 ? (
          <EmptyState title="No complaints in this queue" description="Everything looks clear here." />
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
                  <th className="px-6 py-3 font-semibold">Assigned / Claimed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.map((c) => (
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
                    <td className="px-6 py-3.5 text-xs text-[var(--text-muted)]">Block {c.block} • {c.room_no}</td>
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
