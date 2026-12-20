export const ALL_ROLES = ['employee', 'manager', 'admin'];
export const REVIEWER_ROLES = ['manager', 'admin'];
export const ADMIN_ROLES = ['admin'];

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', roles: ALL_ROLES },
  { to: '/timesheet', label: 'My timesheet', roles: ALL_ROLES },
  { to: '/reports/me', label: 'My summary', roles: ALL_ROLES },
  { to: '/approvals', label: 'Approvals', roles: REVIEWER_ROLES },
  { to: '/reports/monthly', label: 'Monthly grid', roles: REVIEWER_ROLES },
  { to: '/reports/employees', label: 'Employee totals', roles: REVIEWER_ROLES },
  { to: '/reports/projects', label: 'Project totals', roles: REVIEWER_ROLES },
  { to: '/reports/compliance', label: 'Compliance', roles: REVIEWER_ROLES },
  { to: '/admin/employees', label: 'Employees', roles: ADMIN_ROLES },
  { to: '/admin/projects', label: 'Projects', roles: ADMIN_ROLES },
  { to: '/admin/holidays', label: 'Holidays', roles: ADMIN_ROLES },
  { to: '/admin/audit', label: 'Audit log', roles: ADMIN_ROLES },
  { to: '/profile', label: 'My profile', roles: ALL_ROLES },
];
