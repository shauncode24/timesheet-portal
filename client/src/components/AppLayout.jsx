import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { NAV_ITEMS } from '../routes/navigation.js';

const linkClass = ({ isActive }) =>
  `block rounded-md px-3 py-2 text-sm ${
    isActive ? 'bg-accent text-accent-contrast' : 'text-ink-muted hover:bg-surface-muted'
  }`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  // While a password change is forced, every other link would only redirect back.
  const items = user.mustChangePassword
    ? []
    : NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <p className="font-semibold">TimeSheet Portal</p>
        <div className="flex min-w-0 items-center gap-3">
          <p className="truncate text-sm text-ink-muted">
            {user.name} ({user.role})
          </p>
          <button type="button" className="btn shrink-0" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav aria-label="Main" className="border-b border-line bg-surface p-2 md:w-52 md:border-r md:border-b-0">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === '/'} className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
