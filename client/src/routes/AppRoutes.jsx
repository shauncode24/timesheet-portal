import { createBrowserRouter, Navigate } from 'react-router';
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

export const router = createBrowserRouter([
  { path: 'login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'timesheet', element: <TimesheetPage /> },
          { path: 'reports/me', element: <MySummaryPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'change-password', element: <ChangePasswordPage /> },
          {
            element: <RoleRoute roles={REVIEWER_ROLES} />,
            children: [
              { path: 'approvals', element: <ApprovalsPage /> },
              { path: 'reports/monthly', element: <MonthlyPage /> },
              { path: 'reports/employees', element: <EmployeeTotalsPage /> },
              { path: 'reports/projects', element: <ProjectTotalsPage /> },
              { path: 'reports/compliance', element: <CompliancePage /> },
            ],
          },
          {
            element: <RoleRoute roles={ADMIN_ROLES} />,
            children: [
              { path: 'admin/employees', element: <EmployeesPage /> },
              { path: 'admin/projects', element: <ProjectsPage /> },
              { path: 'admin/holidays', element: <HolidaysPage /> },
              { path: 'admin/audit', element: <AuditPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
