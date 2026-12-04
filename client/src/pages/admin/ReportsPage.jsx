import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import Layout from '../../components/Layout';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { BRAND } from '../../config/brand';
import api from '../../api/axios';

const COLORS = ['#4F46E5', '#14B8A6', '#F59E0B', '#F43F5E', '#8B5CF6', '#0EA5E9', '#16A34A', '#DC2626'];

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [categories, setCategories] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories?all=true').then((res) => setCategories(res.data.categories));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (catFilter) params.category_id = catFilter;
    if (statusFilter) params.status = statusFilter;

    api.get('/reports', { params })
      .then((res) => setReport(res.data))
      .finally(() => setLoading(false));
  }, [startDate, endDate, catFilter, statusFilter]);

  const exportCSV = () => {
    if (!report) return;
    const rows = [
      ['HostelCare Report', BRAND.hostelName, new Date().toLocaleDateString()],
      [],
      ['Summary', 'Value'],
      ['Total Complaints', report.summary.total],
      ['Resolved / Confirmed', report.summary.resolvedCount],
      ['Avg Resolution Hours', report.summary.avgResolutionHours],
      ['Total Vendor Expense (Rs.)', report.summary.totalVendorExpense],
      [],
      ['Staff Name', 'Total Assigned', 'Resolved', 'Open', 'Avg Hours', 'Avg Rating'],
      ...report.staffPerformance.map((s) => [
        s.name, s.total_assigned, s.resolved_count, s.open_count,
        s.avg_hours ? s.avg_hours.toFixed(1) : '0',
        s.avg_rating ? s.avg_rating.toFixed(1) : 'N/A',
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hostelcare-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout title="Reports & Analytics" breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Reports' }]}>
      {/* Print Header */}
      <div className="hidden print-only mb-6 border-b pb-4">
        <h1 className="text-xl font-bold">{BRAND.hostelName} — HostelCare Report</h1>
        <p className="text-xs text-slate-600">Generated on: {new Date().toLocaleString()}</p>
      </div>

      {/* Filters & Export */}
      <div className="surface-card rounded-2xl p-4 mb-6 flex flex-wrap gap-3 items-center justify-between no-print">
        <div className="flex flex-wrap gap-2.5">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          />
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Confirmed">Confirmed</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            <Printer className="w-4 h-4" /> Print / PDF
          </button>
        </div>
      </div>

      {loading || !report ? (
        <TableSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-xl p-5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">Total Complaints</p>
              <p className="text-3xl font-extrabold text-[var(--text-strong)] mt-1">{report.summary.total}</p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">Resolved / Confirmed</p>
              <p className="text-3xl font-extrabold text-green-600 mt-1">{report.summary.resolvedCount}</p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">Avg Resolution Time</p>
              <p className="text-3xl font-extrabold text-indigo-600 mt-1">{report.summary.avgResolutionHours} hrs</p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">Total Vendor Expense</p>
              <p className="text-3xl font-extrabold text-amber-600 mt-1">₹{report.summary.totalVendorExpense}</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-4">Complaints by Category</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-4">Complaints by Status</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={report.byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                      {report.byStatus.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-[var(--text-strong)] mb-4">Complaints Trend (Per Day)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.perDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#14B8A6" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Staff Performance Table */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Staff Performance &amp; Workload</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-6 py-3">Staff</th>
                    <th className="px-6 py-3">Assigned</th>
                    <th className="px-6 py-3">Resolved</th>
                    <th className="px-6 py-3">Open</th>
                    <th className="px-6 py-3">Avg Resolution</th>
                    <th className="px-6 py-3">Avg Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {report.staffPerformance.map((s) => (
                    <tr key={s.id}>
                      <td className="px-6 py-3 font-bold text-[var(--text-strong)]">{s.name}</td>
                      <td className="px-6 py-3">{s.total_assigned}</td>
                      <td className="px-6 py-3 text-green-600 font-semibold">{s.resolved_count}</td>
                      <td className="px-6 py-3 text-amber-600 font-semibold">{s.open_count}</td>
                      <td className="px-6 py-3">{s.avg_hours ? `${s.avg_hours.toFixed(1)} hrs` : '—'}</td>
                      <td className="px-6 py-3 font-semibold">{s.avg_rating ? `${s.avg_rating.toFixed(1)} ★` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vendor Expense Table */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Vendor Expenses</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="px-6 py-3">Complaint</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Vendor</th>
                    <th className="px-6 py-3">Estimated</th>
                    <th className="px-6 py-3">Actual</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {report.vendorExpenses.map((v, i) => (
                    <tr key={i}>
                      <td className="px-6 py-3 font-bold text-[var(--primary-600)]">{v.complaint_code}</td>
                      <td className="px-6 py-3">{v.category_name}</td>
                      <td className="px-6 py-3">{v.vendor_name}</td>
                      <td className="px-6 py-3">₹{v.estimated_cost}</td>
                      <td className="px-6 py-3 font-bold">{v.actual_cost != null ? `₹${v.actual_cost}` : '—'}</td>
                      <td className="px-6 py-3">{v.approval_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
