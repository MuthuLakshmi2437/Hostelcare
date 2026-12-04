import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Truck, CheckSquare, Upload, Loader2, Star } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function StaffComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Vendor form
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [estimatedCost, setEstimatedCost] = useState('');

  // Complete form
  const [showCompleteForm, setShowCompleteForm] = useState(false);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [actualCost, setActualCost] = useState('');
  const [completedDate, setCompletedDate] = useState(new Date().toISOString().slice(0, 10));
  const [completeNote, setCompleteNote] = useState('');

  const fetchDetail = async () => {
    try {
      const res = await api.get(`/complaints/${id}`);
      setData(res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Access denied or not found', 'error');
      navigate('/staff/complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleStartWork = async () => {
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/start`);
      addToast('Work started!', 'success');
      fetchDetail();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to start work', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVendorSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(vendorContact.trim())) {
      return addToast('Vendor contact must be 10 digits', 'error');
    }
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/vendor`, {
        vendor_name: vendorName,
        contact: vendorContact,
        visit_date: visitDate,
        estimated_cost: Number(estimatedCost),
      });
      addToast('Forwarded to vendor for admin approval', 'success');
      setShowVendorForm(false);
      fetchDetail();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to forward to vendor', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!proofPhoto) {
      return addToast('Proof photo is required', 'error');
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('proof_photo', proofPhoto);
      if (actualCost !== '') fd.append('actual_cost', actualCost);
      fd.append('completed_date', completedDate);
      if (completeNote) fd.append('note', completeNote);

      await api.post(`/complaints/${id}/complete`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      addToast('Marked Work Completed! Warden notified for verification.', 'success');
      setShowCompleteForm(false);
      fetchDetail();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to mark completed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Complaint Detail" breadcrumbs={[{ label: 'My Assigned', to: '/staff/complaints' }, { label: 'Detail' }]}>
        <TableSkeleton rows={6} />
      </Layout>
    );
  }

  const { complaint: c, timeline, vendors, feedback } = data;
  const latestVendor = vendors?.[0];

  return (
    <Layout
      title={`Task ${c.complaint_code}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/staff' },
        { label: 'My Assigned', to: '/staff/complaints' },
        { label: c.complaint_code },
      ]}
    >
      <button
        onClick={() => navigate('/staff/complaints')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary-600)] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Assigned
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                <span className="text-[var(--text-muted)] block">Student</span>
                <span className="font-bold text-[var(--text-strong)]">{c.student_name} ({c.student_username})</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Category</span>
                <span className="font-bold text-[var(--text-strong)]">{c.category_name}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block">Location</span>
                <span className="font-bold text-[var(--text-strong)]">Block {c.block} • {c.room_no}</span>
              </div>
            </div>

            {c.assign_remark && (
              <div className="mb-4 p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 text-xs">
                <span className="font-bold text-indigo-800 dark:text-indigo-300">Admin Instruction: </span>
                <span className="text-[var(--text-strong)]">{c.assign_remark}</span>
              </div>
            )}

            {c.reopen_reason && (
              <div className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs">
                <span className="font-bold text-red-700 dark:text-red-300">Reopen Reason: </span>
                <span className="text-[var(--text-strong)]">{c.reopen_reason}</span>
              </div>
            )}

            <p className="text-sm text-[var(--text-strong)] leading-relaxed">{c.description}</p>

            {c.photo && (
              <div className="mt-4">
                <img src={c.photo} alt="Student upload" className="max-h-56 rounded-xl border border-[var(--border)] object-cover" />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {['Assigned', 'In Progress', 'Forwarded to Vendor'].includes(c.status) && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Actions</h3>
              <div className="flex flex-wrap gap-3">
                {c.status === 'Assigned' && (
                  <button
                    onClick={handleStartWork}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                  >
                    <Play className="w-4 h-4" />
                    Start Work
                  </button>
                )}

                {['In Progress', 'Forwarded to Vendor'].includes(c.status) && (
                  <>
                    <button
                      onClick={() => { setShowVendorForm(!showVendorForm); setShowCompleteForm(false); }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white text-sm font-semibold hover:bg-purple-700"
                    >
                      <Truck className="w-4 h-4" />
                      {latestVendor?.approval_status === 'Rejected' ? 'Revise Vendor Request' : 'Forward to Vendor'}
                    </button>
                    <button
                      onClick={() => { setShowCompleteForm(!showCompleteForm); setShowVendorForm(false); }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700"
                    >
                      <CheckSquare className="w-4 h-4" />
                      Mark Work Completed
                    </button>
                  </>
                )}
              </div>

              {showVendorForm && (
                <form onSubmit={handleVendorSubmit} className="pt-4 border-t border-[var(--border)] space-y-3">
                  <h4 className="text-sm font-bold text-[var(--text-strong)]">Vendor Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Vendor Name"
                      value={vendorName}
                      onChange={(e) => setVendorName(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="10-digit Contact"
                      value={vendorContact}
                      onChange={(e) => setVendorContact(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                    <input
                      type="number"
                      required
                      min="0"
                      placeholder="Estimated Cost (Rs.)"
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700"
                  >
                    Submit for Admin Approval
                  </button>
                </form>
              )}

              {showCompleteForm && (
                <form onSubmit={handleCompleteSubmit} className="pt-4 border-t border-[var(--border)] space-y-3">
                  <h4 className="text-sm font-bold text-[var(--text-strong)]">Complete Work (Proof Photo Required)</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="0"
                      placeholder="Actual Cost (Rs., optional)"
                      value={actualCost}
                      onChange={(e) => setActualCost(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={completedDate}
                      onChange={(e) => setCompletedDate(e.target.value)}
                      className="px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Completion note (optional)"
                    value={completeNote}
                    onChange={(e) => setCompleteNote(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <label className="flex items-center gap-2 px-4 py-3 rounded-xl border border-dashed border-[var(--border)] cursor-pointer text-xs font-semibold">
                    <Upload className="w-4 h-4 text-[var(--primary-600)]" />
                    {proofPhoto ? proofPhoto.name : 'Upload Proof Photo (Required) *'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setProofPhoto(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Submit Completion
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Vendor History */}
          {vendors?.length > 0 && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-3">Vendor Details</h3>
              <div className="space-y-3">
                {vendors.map((v) => (
                  <div key={v.id} className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-xs space-y-1">
                    <div className="flex justify-between font-bold text-[var(--text-strong)]">
                      <span>Attempt #{v.attempt_no}: {v.vendor_name} ({v.contact})</span>
                      <span>{v.approval_status}</span>
                    </div>
                    <p>Visit: {v.visit_date} | Est: ₹{v.estimated_cost} {v.actual_cost != null ? `| Actual: ₹${v.actual_cost}` : ''}</p>
                    {v.admin_remark && <p className="text-indigo-700 dark:text-indigo-300">Admin Remark: {v.admin_remark}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {feedback && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-sm font-bold text-[var(--text-strong)] mb-2">Student Feedback</h3>
              <div className="flex items-center gap-1 mb-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-4 h-4 ${s <= feedback.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                ))}
              </div>
              {feedback.comment && <p className="text-sm">{feedback.comment}</p>}
            </div>
          )}
        </div>

        {/* Right: Full Timeline */}
        <div className="surface-card rounded-2xl p-6 h-fit">
          <h3 className="text-base font-bold text-[var(--text-strong)] mb-5">Activity Timeline</h3>
          <div className="relative pl-5 border-l-2 border-indigo-200 dark:border-indigo-800 space-y-5">
            {timeline.map((t) => (
              <div key={t.id} className="relative">
                <span className="absolute -left-[25px] top-1 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-[var(--bg-surface)]" />
                <p className="text-xs font-bold text-[var(--text-strong)]">{t.status}</p>
                {t.note && <p className="text-xs text-[var(--text-body)] mt-0.5">{t.note}</p>}
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {t.changed_by_name} • {new Date(t.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
