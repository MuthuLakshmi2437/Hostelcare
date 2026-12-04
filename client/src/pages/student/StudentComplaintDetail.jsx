import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, RotateCcw, Star, ArrowLeft, Loader2 } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function StudentComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reopenMode, setReopenMode] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDetail = async () => {
    try {
      const res = await api.get(`/complaints/${id}`);
      setData(res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Complaint not found', 'error');
      navigate('/student/complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleConfirm = async (confirmed) => {
    if (!confirmed && !reopenReason.trim()) {
      return addToast('Please provide a reason for reopening', 'error');
    }
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/confirm`, {
        confirmed,
        reason: confirmed ? undefined : reopenReason.trim(),
      });
      addToast(confirmed ? 'Thank you for confirming!' : 'Complaint reopened and sent to Warden.', 'success');
      setReopenMode(false);
      setReopenReason('');
      fetchDetail();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/feedback`, { rating, comment });
      addToast('Feedback submitted! Thank you.', 'success');
      fetchDetail();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit feedback', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Complaint Details" breadcrumbs={[{ label: 'My Complaints', to: '/student/complaints' }, { label: 'Detail' }]}>
        <TableSkeleton rows={6} />
      </Layout>
    );
  }

  const { complaint: c, timeline, feedback } = data;

  return (
    <Layout
      title={`Complaint ${c.complaint_code}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/student' },
        { label: 'My Complaints', to: '/student/complaints' },
        { label: c.complaint_code },
      ]}
    >
      <button
        onClick={() => navigate('/student/complaints')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary-600)] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Complaints
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Details + Actions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="surface-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-lg font-extrabold text-[var(--primary-600)]">{c.complaint_code}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {new Date(c.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs mb-4 p-3.5 rounded-xl bg-[var(--bg-subtle)]">
              <div>
                <span className="text-[var(--text-muted)] block">Category</span>
                <span className="font-bold text-[var(--text-strong)]">{c.category_name}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Location</span>
                <span className="font-bold text-[var(--text-strong)]">Block {c.block} • {c.room_no}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Date of Occurrence</span>
                <span className="font-bold text-[var(--text-strong)]">{c.date_of_occurrence}</span>
              </div>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">Description</h3>
            <p className="text-sm text-[var(--text-strong)] leading-relaxed">{c.description}</p>

            {c.photo && (
              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">Attached Photo</h3>
                <img src={c.photo} alt="Complaint" className="max-h-64 rounded-xl border border-[var(--border)] object-cover" />
              </div>
            )}
          </div>

          {/* Confirm / Reopen when Resolved */}
          {c.status === 'Resolved' && (
            <div className="surface-card rounded-2xl p-6 border-l-4 border-l-green-600">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Is your issue resolved?</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
                Please confirm if the work was completed satisfactorily, or reopen if it is still not fixed.
              </p>

              {!reopenMode ? (
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleConfirm(true)}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition disabled:opacity-70"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Yes, issue fixed
                  </button>
                  <button
                    onClick={() => setReopenMode(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-300 text-red-600 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    No, not fixed
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Please describe why the issue is not fixed..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)]"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleConfirm(false)}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                    >
                      Submit Reopen
                    </button>
                    <button
                      onClick={() => setReopenMode(false)}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Feedback Form when Confirmed */}
          {c.status === 'Confirmed' && !feedback && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-1">Rate &amp; Give Feedback</h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">Share your experience with the resolution.</p>
              <form onSubmit={handleFeedback} className="space-y-4">
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 transition transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-bold text-[var(--text-strong)]">{rating} / 5</span>
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional comment..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Feedback
                </button>
              </form>
            </div>
          )}

          {feedback && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-sm font-bold text-[var(--text-strong)] mb-2">Your Feedback</h3>
              <div className="flex items-center gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-4 h-4 ${s <= feedback.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                ))}
              </div>
              {feedback.comment && <p className="text-sm text-[var(--text-body)]">{feedback.comment}</p>}
            </div>
          )}
        </div>

        {/* Right: Simplified Student Timeline */}
        <div className="surface-card rounded-2xl p-6 h-fit">
          <h3 className="text-base font-bold text-[var(--text-strong)] mb-5">Progress Timeline</h3>
          <div className="relative pl-5 border-l-2 border-indigo-200 dark:border-indigo-800 space-y-6">
            {timeline.map((step, idx) => (
              <div key={step.id || idx} className="relative">
                <span className="absolute -left-[25px] top-1 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-[var(--bg-surface)]" />
                <p className="text-sm font-bold text-[var(--text-strong)]">{step.label}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {new Date(step.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
