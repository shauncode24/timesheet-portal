import { Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { useSidebarState } from '../hooks/useSidebarState.js';
import Sidebar from './Sidebar.jsx';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [collapsed, toggleSidebar] = useSidebarState();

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
        <Outlet />
      </main>
    </div>
  );
}
