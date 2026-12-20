import { Navigate, Route, Routes } from 'react-router';
import AppLayout from '../components/AppLayout.jsx';
import ApprovalsPage from '../pages/approvals/ApprovalsPage.jsx';
import AuditPage from '../pages/admin/AuditPage.jsx';
import EmployeesPage from '../pages/admin/EmployeesPage.jsx';
import HolidaysPage from '../pages/admin/HolidaysPage.jsx';
import ProjectsPage from '../pages/admin/ProjectsPage.jsx';
import ChangePasswordPage from '../pages/ChangePasswordPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import ProfilePage from '../pages/ProfilePage.jsx';
import CompliancePage from '../pages/reports/CompliancePage.jsx';
import EmployeeTotalsPage from '../pages/reports/EmployeeTotalsPage.jsx';
import MonthlyPage from '../pages/reports/MonthlyPage.jsx';
import MySummaryPage from '../pages/reports/MySummaryPage.jsx';
import ProjectTotalsPage from '../pages/reports/ProjectTotalsPage.jsx';
import TimesheetPage from '../pages/timesheet/TimesheetPage.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleRoute from './RoleRoute.jsx';
import { ADMIN_ROLES, REVIEWER_ROLES } from './navigation.js';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="timesheet" element={<TimesheetPage />} />
          <Route path="reports/me" element={<MySummaryPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="change-password" element={<ChangePasswordPage />} />
          <Route element={<RoleRoute roles={REVIEWER_ROLES} />}>
            <Route path="approvals" element={<ApprovalsPage />} />
            <Route path="reports/monthly" element={<MonthlyPage />} />
            <Route path="reports/employees" element={<EmployeeTotalsPage />} />
            <Route path="reports/projects" element={<ProjectTotalsPage />} />
            <Route path="reports/compliance" element={<CompliancePage />} />
          </Route>
          <Route element={<RoleRoute roles={ADMIN_ROLES} />}>
            <Route path="admin/employees" element={<EmployeesPage />} />
            <Route path="admin/projects" element={<ProjectsPage />} />
            <Route path="admin/holidays" element={<HolidaysPage />} />
            <Route path="admin/audit" element={<AuditPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
