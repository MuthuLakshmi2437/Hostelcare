import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, PlusCircle } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import api from '../../api/axios';

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (catFilter) params.category_id = catFilter;
      const res = await api.get('/complaints', { params });
      setComplaints(res.data.complaints);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories));
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchComplaints, 200);
    return () => clearTimeout(t);
  }, [search, statusFilter, catFilter]);

  return (
    <Layout
      title="My Complaints"
      breadcrumbs={[{ label: 'Dashboard', to: '/student' }, { label: 'My Complaints' }]}
    >
      <div className="surface-card rounded-2xl p-5 mb-6">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, room, or description..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)]"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Reopened">Reopened</option>
              <option value="Confirmed">Confirmed</option>
            </select>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)]"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <button
              onClick={() => navigate('/student/raise')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
            >
              <PlusCircle className="w-4 h-4" />
              New
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5"><TableSkeleton rows={5} /></div>
        ) : complaints.length === 0 ? (
          <EmptyState title="No complaints found" description="Try adjusting your filters or raise a new complaint." />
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
                  <th className="px-6 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {complaints.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/student/complaints/${c.id}`)}
                    className="hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition"
                  >
                    <td className="px-6 py-3.5 font-bold text-[var(--primary-600)]">{c.complaint_code}</td>
                    <td className="px-6 py-3.5 font-medium text-[var(--text-strong)]">{c.category_name}</td>
                    <td className="px-6 py-3.5 text-xs text-[var(--text-muted)]">Block {c.block} • {c.room_no}</td>
                    <td className="px-6 py-3.5"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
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
