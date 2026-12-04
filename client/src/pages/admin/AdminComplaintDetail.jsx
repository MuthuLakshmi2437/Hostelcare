import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, ShieldCheck, CheckCircle2, RotateCcw, Star, ThumbsUp, ThumbsDown } from 'lucide-react';
import Layout from '../../components/Layout';
import { StatusBadge, PriorityBadge, AvailabilityBadge, EscalatedBadge } from '../../components/Badges';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import api from '../../api/axios';

export default function AdminComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Assign
  const [selectedStaff, setSelectedStaff] = useState('');
  const [assignRemark, setAssignRemark] = useState('');

  // Vendor approval
  const [vendorRemark, setVendorRemark] = useState('');

  // Verify
  const [verifyRemark, setVerifyRemark] = useState('');
  const [sendBackMode, setSendBackMode] = useState(false);
  const [sendBackReason, setSendBackReason] = useState('');

  // Security action
  const [secRemark, setSecRemark] = useState('');

  const fetchAll = async () => {
    try {
      const [cRes, sRes] = await Promise.all([api.get(`/complaints/${id}`), api.get('/staff')]);
      setData(cRes.data);
      setStaffList(sRes.data.staff);
    } catch (err) {
      addToast(err.response?.data?.message || 'Complaint not found', 'error');
      navigate('/admin/complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [id]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedStaff) return addToast('Please select a staff member', 'error');
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/assign`, { staff_id: Number(selectedStaff), remark: assignRemark });
      addToast('Complaint assigned successfully!', 'success');
      setAssignRemark('');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Assignment failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaim = async () => {
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/claim`);
      addToast('Security complaint claimed', 'success');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Claim failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSecurityAction = async (status) => {
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/security-action`, { status, remark: secRemark });
      addToast(`Marked as ${status}`, 'success');
      setSecRemark('');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVendorDecision = async (decision) => {
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/vendor-approval`, { decision, remark: vendorRemark });
      addToast(`Vendor request ${decision}`, 'success');
      setVendorRemark('');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (action) => {
    if (action === 'send_back' && !sendBackReason.trim()) {
      return addToast('Please provide a reason to send back', 'error');
    }
    setSubmitting(true);
    try {
      await api.post(`/complaints/${id}/verify`, {
        action,
        remark: action === 'resolve' ? verifyRemark : sendBackReason,
      });
      addToast(action === 'resolve' ? 'Verified & Marked Resolved!' : 'Sent back to staff', 'success');
      setSendBackMode(false);
      setSendBackReason('');
      setVerifyRemark('');
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Verification failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Complaint Detail" breadcrumbs={[{ label: 'All Complaints', to: '/admin/complaints' }, { label: 'Detail' }]}>
        <TableSkeleton rows={6} />
      </Layout>
    );
  }

  const { complaint: c, timeline, vendors, feedback } = data;
  const pendingVendor = vendors?.find((v) => v.approval_status === 'Pending');
  const eligibleStaff = staffList.filter(
    (s) => s.is_active && s.categories?.some((cat) => cat.id === c.category_id)
  );

  return (
    <Layout
      title={`Complaint ${c.complaint_code}`}
      breadcrumbs={[
        { label: 'Dashboard', to: '/admin' },
        { label: 'All Complaints', to: '/admin/complaints' },
        { label: c.complaint_code },
      ]}
    >
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary-600)] mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Core Info */}
          <div className="surface-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-lg font-extrabold text-[var(--primary-600)]">{c.complaint_code}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
                <EscalatedBadge level={c.status === 'Pending' ? c.escalation_level : 0} />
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

            <p className="text-sm text-[var(--text-strong)] leading-relaxed">{c.description}</p>

            {c.reopen_reason && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs">
                <span className="font-bold text-red-700 dark:text-red-300">Reopen Reason: </span>
                <span>{c.reopen_reason}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {c.photo && (
                <div>
                  <span className="text-xs font-bold text-[var(--text-muted)] block mb-1.5">Student Photo</span>
                  <img src={c.photo} alt="Complaint" className="max-h-52 rounded-xl border border-[var(--border)] object-cover" />
                </div>
              )}
              {c.proof_photo && (
                <div>
                  <span className="text-xs font-bold text-[var(--text-muted)] block mb-1.5">Staff Proof Photo</span>
                  <img src={c.proof_photo} alt="Proof" className="max-h-52 rounded-xl border border-[var(--border)] object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* Manual Assignment / Reassignment Panel */}
          {c.handled_by === 'staff' && ['Pending', 'Assigned', 'Reopened'].includes(c.status) && (
            <div className="surface-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <UserPlus className="w-5 h-5 text-[var(--primary-600)]" />
                <h3 className="text-base font-bold text-[var(--text-strong)]">
                  {c.status === 'Reopened' ? 'Reassign Complaint to Staff' : 'Assign to Maintenance Staff'}
                </h3>
              </div>

              {eligibleStaff.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                  No active maintenance staff is currently mapped to <strong>{c.category_name}</strong>.{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/admin/manage')}
                    className="underline font-bold ml-1"
                  >
                    Configure staff specializations in Categories &amp; Staff
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                    {eligibleStaff.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => s.is_available && setSelectedStaff(String(s.id))}
                        className={`p-3 rounded-xl border text-xs transition ${
                          !s.is_available
                            ? 'opacity-55 cursor-not-allowed border-[var(--border)]'
                            : String(selectedStaff) === String(s.id)
                            ? 'border-indigo-600 bg-[var(--bg-subtle)] cursor-pointer ring-2 ring-indigo-500/30'
                            : 'border-[var(--border)] hover:bg-[var(--bg-subtle)]/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-[var(--text-strong)]">{s.name}</span>
                          <AvailabilityBadge status={s.availability_status} />
                        </div>
                        <p className="text-[var(--text-muted)]">Open complaints: {s.open_count}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAssign} className="space-y-3">
                    <select
                      required
                      value={selectedStaff}
                      onChange={(e) => setSelectedStaff(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    >
                      <option value="">-- Select Maintenance Staff --</option>
                      {eligibleStaff.map((s) => (
                        <option key={s.id} value={s.id} disabled={!s.is_available}>
                          {s.name} ({s.availability_status} • {s.open_count} open)
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={assignRemark}
                      onChange={(e) => setAssignRemark(e.target.value)}
                      placeholder="Optional instruction remark for staff..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                    >
                      {c.status === 'Reopened' || c.assigned_staff_id ? 'Reassign Staff' : 'Assign Staff'}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* Security Claim / Action */}
          {c.handled_by === 'admin' && !['Resolved', 'Confirmed'].includes(c.status) && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-[var(--text-strong)]">Security Complaint Handling</h3>
              </div>
              {!c.claimed_by_admin_id ? (
                <button
                  onClick={handleClaim}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  Claim / Take up
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-indigo-600">Claimed by {c.claimed_by_admin_name}</p>
                  <input
                    type="text"
                    value={secRemark}
                    onChange={(e) => setSecRemark(e.target.value)}
                    placeholder="Action remark..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <div className="flex gap-3">
                    {c.status === 'Under Review' && (
                      <button
                        onClick={() => handleSecurityAction('Action Taken')}
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                      >
                        Mark Action Taken
                      </button>
                    )}
                    <button
                      onClick={() => handleSecurityAction('Resolved')}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pending Vendor Approval */}
          {pendingVendor && (
            <div className="surface-card rounded-2xl p-6 border-l-4 border-l-purple-600 space-y-3">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Pending Vendor Cost Approval</h3>
              <p className="text-sm">
                <strong>{pendingVendor.vendor_name}</strong> ({pendingVendor.contact}) • Visit: {pendingVendor.visit_date} • Est. Cost: <strong>₹{pendingVendor.estimated_cost}</strong>
              </p>
              <input
                type="text"
                value={vendorRemark}
                onChange={(e) => setVendorRemark(e.target.value)}
                placeholder="Approval / Rejection remark..."
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => handleVendorDecision('Approved')}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold"
                >
                  <ThumbsUp className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={() => handleVendorDecision('Rejected')}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                >
                  <ThumbsDown className="w-4 h-4" /> Reject
                </button>
              </div>
            </div>
          )}

          {/* Work Completed Verification */}
          {c.status === 'Work Completed' && (
            <div className="surface-card rounded-2xl p-6 border-l-4 border-l-cyan-600 space-y-4">
              <h3 className="text-base font-bold text-[var(--text-strong)]">Verify Completed Work</h3>
              {!sendBackMode ? (
                <>
                  <input
                    type="text"
                    value={verifyRemark}
                    onChange={(e) => setVerifyRemark(e.target.value)}
                    placeholder="Optional verification remark..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleVerify('resolve')}
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Verify &amp; Mark Resolved
                    </button>
                    <button
                      onClick={() => setSendBackMode(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-300 text-red-600 text-sm font-semibold"
                    >
                      <RotateCcw className="w-4 h-4" /> Send back to staff
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={sendBackReason}
                    onChange={(e) => setSendBackReason(e.target.value)}
                    placeholder="Reason for sending back to staff..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleVerify('send_back')}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
                    >
                      Confirm Send Back
                    </button>
                    <button
                      onClick={() => setSendBackMode(false)}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Student Feedback */}
          {feedback && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-2">Student Feedback</h3>
              <div className="flex items-center gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-5 h-5 ${s <= feedback.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                ))}
                <span className="ml-2 text-xs font-bold">{feedback.rating}/5</span>
              </div>
              {feedback.comment && <p className="text-sm text-[var(--text-body)]">{feedback.comment}</p>}
              <p className="text-xs text-[var(--text-muted)] mt-2">
                By {feedback.student_name} • {new Date(feedback.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
              </p>
            </div>
          )}

          {/* Vendor History */}
          {vendors?.length > 0 && (
            <div className="surface-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-[var(--text-strong)] mb-3">Vendor &amp; Cost History</h3>
              <div className="space-y-2.5">
                {vendors.map((v) => (
                  <div key={v.id} className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-xs space-y-1">
                    <div className="flex justify-between font-bold text-[var(--text-strong)]">
                      <span>Attempt #{v.attempt_no}: {v.vendor_name} ({v.contact})</span>
                      <span>{v.approval_status}</span>
                    </div>
                    <p>Visit: {v.visit_date} | Est: ₹{v.estimated_cost} {v.actual_cost != null ? `| Actual: ₹${v.actual_cost}` : ''}</p>
                    {v.admin_remark && <p>Remark: {v.admin_remark}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Full Timeline */}
        <div className="surface-card rounded-2xl p-6 h-fit">
          <h3 className="text-base font-bold text-[var(--text-strong)] mb-5">Full Activity Timeline</h3>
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
