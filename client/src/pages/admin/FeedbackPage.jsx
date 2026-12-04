import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import Layout from '../../components/Layout';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import api from '../../api/axios';

export default function FeedbackPage() {
  const [data, setData] = useState({ feedback: [], avgByCategory: [], avgByStaff: [] });
  const [categories, setCategories] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [catFilter, setCatFilter] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/categories?all=true'), api.get('/staff')]).then(([cRes, sRes]) => {
      setCategories(cRes.data.categories);
      setStaffList(sRes.data.staff);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (catFilter) params.category_id = catFilter;
    if (staffFilter) params.staff_id = staffFilter;
    if (ratingFilter) params.rating = ratingFilter;

    api.get('/reports/feedback', { params })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [catFilter, staffFilter, ratingFilter]);

  return (
    <Layout title="Student Feedback" breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'Feedback' }]}>
      <div className="surface-card rounded-2xl p-4 mb-6 flex flex-wrap gap-3">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Staff</option>
          {staffList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg-page)] text-sm"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} Stars</option>)}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : data.feedback.length === 0 ? (
        <div className="surface-card rounded-2xl p-6">
          <EmptyState title="No feedback found" description="No student feedback matches the selected filters." />
        </div>
      ) : (
        <div className="space-y-3">
          {data.feedback.map((f) => {
            const isLow = f.rating <= 2;
            return (
              <div
                key={f.id}
                className={`surface-card rounded-2xl p-5 border-l-4 ${
                  isLow ? 'border-l-red-600 bg-red-50/40 dark:bg-red-900/10' : 'border-l-amber-400'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--primary-600)] text-sm">{f.complaint_code}</span>
                    <span className="text-xs text-[var(--text-muted)]">• {f.category_name}</span>
                    {f.staff_name && <span className="text-xs text-[var(--text-muted)]">• {f.staff_name}</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= f.rating
                            ? isLow ? 'text-red-500 fill-red-500' : 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {f.comment && <p className="text-sm text-[var(--text-strong)]">{f.comment}</p>}
                <p className="text-xs text-[var(--text-muted)] mt-2">
                  {f.student_name} ({f.student_username}) • {new Date(f.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
