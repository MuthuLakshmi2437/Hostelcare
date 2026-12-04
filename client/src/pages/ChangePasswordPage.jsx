import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';

export default function ChangePasswordPage() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      return addToast('New password must be at least 6 characters', 'error');
    }
    if (newPassword !== confirmPassword) {
      return addToast('New passwords do not match', 'error');
    }
    setLoading(true);
    try {
      await api.post('/auth/change-password', { oldPassword, newPassword, confirmPassword });
      addToast('Password updated successfully', 'success');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update password', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Change Password" breadcrumbs={[{ label: 'Change Password' }]}>
      <div className="max-w-lg mx-auto surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] text-[var(--primary-600)] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-strong)]">Update Password</h2>
            <p className="text-xs text-[var(--text-muted)]">Minimum 6 characters required</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-strong)] mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] text-sm text-[var(--text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-500)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-800 text-white text-sm font-semibold shadow-md hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>
    </Layout>
  );
}
