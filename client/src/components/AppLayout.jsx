import { Fragment } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { NAV_ITEMS } from '../routes/navigation.js';

const linkClass = ({ isActive }) =>
  `block rounded-md px-3 py-1.5 text-sm ${
    isActive ? 'bg-surface-muted font-semibold text-accent' : 'text-ink-muted hover:bg-surface-muted'
  }`;

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default function AppLayout() {
  const { user, logout } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.hidden && item.roles.includes(user.role));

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
      <aside className="flex flex-col border-b border-line bg-sidebar px-3 py-6 md:sticky md:top-0 md:h-screen md:w-[12.25rem] md:shrink-0 md:border-r md:border-b-0">
        <p className="font-serif px-3 text-[1.45rem] leading-[1.1] font-semibold text-accent">
          TimeSheet
          <br />
          Portal
        </p>
        <nav aria-label="Main" className="mt-8 flex-1 overflow-y-auto">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {items.map((item, index) => (
              <Fragment key={item.to}>
                {item.section && item.section !== items[index - 1]?.section && (
                  <li className="nav-section w-full">{item.section}</li>
                )}
                <li>
                  <NavLink to={item.to} className={linkClass}>
                    {item.label}
                  </NavLink>
                </li>
              </Fragment>
            ))}
          </ul>
        </nav>
        <div className="mt-4 border-t border-line px-3 pt-4 text-sm">
          <Link to="/profile" className="block">
            <p className="font-semibold">{user.name}</p>
            <p className="text-ink-muted">
              {capitalise(user.role)}
              {user.department && ` · ${user.department}`}
            </p>
          </Link>
          <button type="button" className="mt-2 text-xs text-ink-muted underline" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:px-9 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}