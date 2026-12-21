export const ALL_ROLES = ['employee', 'manager', 'admin'];
export const REVIEWER_ROLES = ['manager', 'admin'];
export const ADMIN_ROLES = ['admin'];

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', roles: ALL_ROLES },
  { to: '/timesheet', label: 'Timesheet', roles: ALL_ROLES },
  { to: '/reports/me', label: 'My reports', roles: ALL_ROLES },
  { to: '/approvals', label: 'Approvals', roles: REVIEWER_ROLES, section: 'Manager' },
  { to: '/reports/monthly', label: 'Monthly grid', roles: REVIEWER_ROLES, section: 'Manager' },
  { to: '/reports/employees', label: 'Employee totals', roles: REVIEWER_ROLES, section: 'Manager' },
  { to: '/reports/projects', label: 'Project totals', roles: REVIEWER_ROLES, section: 'Manager' },
  { to: '/reports/compliance', label: 'Compliance', roles: REVIEWER_ROLES, section: 'Manager' },
  { to: '/admin/employees', label: 'Employees', roles: ADMIN_ROLES, section: 'Admin' },
  { to: '/admin/projects', label: 'Projects', roles: ADMIN_ROLES, section: 'Admin' },
  { to: '/admin/holidays', label: 'Holidays', roles: ADMIN_ROLES, section: 'Admin' },
  { to: '/admin/audit', label: 'Audit log', roles: ADMIN_ROLES, section: 'Admin' },
  { to: '/profile', label: 'My profile', roles: ALL_ROLES, hidden: true },
];