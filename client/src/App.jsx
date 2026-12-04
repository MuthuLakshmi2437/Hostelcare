import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FullPageLoader } from './components/LoadingSkeleton';

import LoginPage from './pages/LoginPage';
import NotificationsPage from './pages/NotificationsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import NotFoundPage from './pages/NotFoundPage';

import StudentDashboard from './pages/student/StudentDashboard';
import RaiseComplaint from './pages/student/RaiseComplaint';
import MyComplaints from './pages/student/MyComplaints';
import StudentComplaintDetail from './pages/student/StudentComplaintDetail';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminComplaints from './pages/admin/AdminComplaints';
import AdminComplaintDetail from './pages/admin/AdminComplaintDetail';
import ManageCategoriesStaff from './pages/admin/ManageCategoriesStaff';
import StudentsPage from './pages/admin/StudentsPage';
import ReportsPage from './pages/admin/ReportsPage';
import FeedbackPage from './pages/admin/FeedbackPage';

import StaffDashboard from './pages/staff/StaffDashboard';
import StaffComplaints from './pages/staff/StaffComplaints';
import StaffComplaintDetail from './pages/staff/StaffComplaintDetail';

function RoleGuard({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Student Routes */}
              <Route path="/student" element={<RoleGuard role="student"><StudentDashboard /></RoleGuard>} />
              <Route path="/student/raise" element={<RoleGuard role="student"><RaiseComplaint /></RoleGuard>} />
              <Route path="/student/complaints" element={<RoleGuard role="student"><MyComplaints /></RoleGuard>} />
              <Route path="/student/complaints/:id" element={<RoleGuard role="student"><StudentComplaintDetail /></RoleGuard>} />
              <Route path="/student/notifications" element={<RoleGuard role="student"><NotificationsPage /></RoleGuard>} />
              <Route path="/student/change-password" element={<RoleGuard role="student"><ChangePasswordPage /></RoleGuard>} />

              {/* Admin Routes */}
              <Route path="/admin" element={<RoleGuard role="admin"><AdminDashboard /></RoleGuard>} />
              <Route path="/admin/complaints" element={<RoleGuard role="admin"><AdminComplaints title="All Complaints" /></RoleGuard>} />
              <Route path="/admin/pending" element={<RoleGuard role="admin"><AdminComplaints queue="pending" title="Pending / Unassigned Queue" /></RoleGuard>} />
              <Route path="/admin/security" element={<RoleGuard role="admin"><AdminComplaints queue="security" title="Security Queue" /></RoleGuard>} />
              <Route path="/admin/vendor-approvals" element={<RoleGuard role="admin"><AdminComplaints queue="vendor-approvals" title="Pending Vendor Approvals" /></RoleGuard>} />
              <Route path="/admin/verification" element={<RoleGuard role="admin"><AdminComplaints queue="verification" title="Work Completed Verification" /></RoleGuard>} />
              <Route path="/admin/reopened" element={<RoleGuard role="admin"><AdminComplaints queue="reopened" title="Reopened Complaints" /></RoleGuard>} />
              <Route path="/admin/complaints/:id" element={<RoleGuard role="admin"><AdminComplaintDetail /></RoleGuard>} />
              <Route path="/admin/manage" element={<RoleGuard role="admin"><ManageCategoriesStaff /></RoleGuard>} />
              <Route path="/admin/students" element={<RoleGuard role="admin"><StudentsPage /></RoleGuard>} />
              <Route path="/admin/reports" element={<RoleGuard role="admin"><ReportsPage /></RoleGuard>} />
              <Route path="/admin/feedback" element={<RoleGuard role="admin"><FeedbackPage /></RoleGuard>} />
              <Route path="/admin/notifications" element={<RoleGuard role="admin"><NotificationsPage /></RoleGuard>} />
              <Route path="/admin/change-password" element={<RoleGuard role="admin"><ChangePasswordPage /></RoleGuard>} />

              {/* Staff Routes */}
              <Route path="/staff" element={<RoleGuard role="staff"><StaffDashboard /></RoleGuard>} />
              <Route path="/staff/complaints" element={<RoleGuard role="staff"><StaffComplaints /></RoleGuard>} />
              <Route path="/staff/complaints/:id" element={<RoleGuard role="staff"><StaffComplaintDetail /></RoleGuard>} />
              <Route path="/staff/notifications" element={<RoleGuard role="staff"><NotificationsPage /></RoleGuard>} />
              <Route path="/staff/change-password" element={<RoleGuard role="staff"><ChangePasswordPage /></RoleGuard>} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
