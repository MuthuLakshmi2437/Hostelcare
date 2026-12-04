import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Check } from 'lucide-react';
import Layout from '../components/Layout';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/LoadingSkeleton';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const fetchNotifs = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications);
    } catch {
      addToast('Failed to load notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {
      addToast('Failed to mark as read', 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      addToast('All notifications marked as read', 'success');
    } catch {
      addToast('Failed to mark all as read', 'error');
    }
  };

  return (
    <Layout title="Notifications" breadcrumbs={[{ label: 'Notifications' }]}>
      <div className="surface-card rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[var(--primary-600)]" />
            <h2 className="text-lg font-bold text-[var(--text-strong)]">All Notifications</h2>
          </div>
          {notifications.some((n) => !n.is_read) && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--primary-600)] hover:opacity-90 transition"
            >
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : notifications.length === 0 ? (
          <EmptyState title="No notifications" description="You are all caught up!" />
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  if (!n.is_read) {
                    await markRead(n.id);
                  }
                  if (n.complaint_id) {
                    navigate(`/${user.role}/complaints/${n.complaint_id}`);
                  }
                }}
                className={`flex items-start justify-between gap-4 p-4 rounded-xl border transition cursor-pointer hover:bg-[var(--bg-subtle)]/70 ${
                  n.is_read
                    ? 'border-[var(--border)] bg-transparent'
                    : 'border-indigo-200 dark:border-indigo-800 bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {!n.is_read && <span className="w-2.5 h-2.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />}
                  <div>
                    <p className={`text-sm ${n.is_read ? 'text-[var(--text-body)]' : 'font-semibold text-[var(--text-strong)]'}`}>
                      {n.message}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      {new Date(n.created_at.replace(' ', 'T') + 'Z').toLocaleString()}
                    </p>
                  </div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      markRead(n.id);
                    }}
                    title="Mark as read"
                    className="p-1.5 rounded-lg text-[var(--primary-600)] hover:bg-indigo-100 dark:hover:bg-indigo-900/40 shrink-0"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
