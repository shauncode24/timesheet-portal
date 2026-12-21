export const ALL_ROLES = ['employee', 'manager', 'admin'];
export const REVIEWER_ROLES = ['manager', 'admin'];
export const ADMIN_ROLES = ['admin'];

/*
 * The sidebar is built from this list. To add a page: add an item to a group (or a new group),
 * give it an `icon` name from components/icons.jsx and the `roles` that may see it. A group
 * with no `label` is shown without a heading. Groups with no visible items disappear.
 */
export const NAV_GROUPS = [
  {
    id: 'main',
    label: null,
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'dashboard', roles: ALL_ROLES },
      { to: '/timesheet', label: 'Timesheet', icon: 'clock', roles: ALL_ROLES },
      { to: '/reports/me', label: 'My reports', icon: 'chart', roles: ALL_ROLES },
    ],
  },
  {
    id: 'manager',
    label: 'Manager',
    items: [
      { to: '/approvals', label: 'Approvals', icon: 'check', roles: REVIEWER_ROLES },
      { to: '/reports/monthly', label: 'Monthly grid', icon: 'grid', roles: REVIEWER_ROLES },
      { to: '/reports/employees', label: 'Employee totals', icon: 'users', roles: REVIEWER_ROLES },
      { to: '/reports/projects', label: 'Project totals', icon: 'folder', roles: REVIEWER_ROLES },
      { to: '/reports/compliance', label: 'Compliance', icon: 'shield', roles: REVIEWER_ROLES },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    items: [
      { to: '/admin/employees', label: 'Employees', icon: 'person', roles: ADMIN_ROLES },
      { to: '/admin/projects', label: 'Projects', icon: 'briefcase', roles: ADMIN_ROLES },
      { to: '/admin/holidays', label: 'Holidays', icon: 'calendar', roles: ADMIN_ROLES },
      { to: '/admin/audit', label: 'Audit log', icon: 'list', roles: ADMIN_ROLES },
    ],
  },
];

// The groups a role can see, each cut down to the items it may open.
export const navFor = (role) =>
  NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
