import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { fetchDashboard } from '../api/dashboard.js';
import { useAuth } from '../hooks/useAuth.js';
import { useSidebarState } from '../hooks/useSidebarState.js';
import Sidebar from './Sidebar.jsx';

const DISMISS_MS = 5 * 60 * 1000;
// These pages already show the missing days, or are where the banner's button leads.
const BANNER_FREE_PATHS = ['/dashboard', '/timesheet'];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [collapsed, toggleSidebar] = useSidebarState();
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const { pathname } = useLocation();
  const { data } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
    enabled: !user.mustChangePassword,
    // Picks up the end-of-day cut-off on a page that has been left open.
    refetchInterval: DISMISS_MS,
  });
  const missingDays = data?.missingDays ?? 0;
  const showReminder = missingDays > 0 && !reminderDismissed && !BANNER_FREE_PATHS.includes(pathname);

  useEffect(() => {
    if (!reminderDismissed) return undefined;
    if (missingDays === 0) {
      setReminderDismissed(false);
      return undefined;
    }
    const timeout = window.setTimeout(() => setReminderDismissed(false), DISMISS_MS);
    return () => window.clearTimeout(timeout);
  }, [reminderDismissed, missingDays]);

  // A forced password change is the whole screen: there is nowhere else to go.
  if (user.mustChangePassword) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full">
          <Outlet />
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar user={user} collapsed={collapsed} onToggle={toggleSidebar} onLogout={logout} />
      <main className="min-w-0 flex-1 p-6 md:px-9 md:py-8">
        {showReminder && (
          // The wrapper grows from nothing, so the page below eases down instead of jumping.
          <div className="banner-enter">
            <div className="min-h-0 overflow-hidden">
              <div role="status" className="card mb-5 flex flex-wrap items-center justify-between gap-3 border-warning">
                <p>
                  <span className="font-semibold">Missing timesheets:</span>{' '}
                  {missingDays} working {missingDays === 1 ? 'day has' : 'days have'} no entries in the last 14 days.
                </p>
                <div className="flex items-center gap-2">
                  <Link to="/timesheet" className="btn btn-primary">Log time</Link>
                  <button type="button" className="btn" onClick={() => setReminderDismissed(true)}>
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
