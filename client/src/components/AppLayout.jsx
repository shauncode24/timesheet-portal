import { NavLink, Outlet } from 'react-router';

const NAV_ITEMS = [{ to: '/', label: 'Home' }];

const linkClass = ({ isActive }) =>
  `block rounded-md px-3 py-2 text-sm ${
    isActive ? 'bg-accent text-accent-contrast' : 'text-ink-muted hover:bg-surface-muted'
  }`;

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-surface px-4 py-3">
        <p className="font-semibold">TimeSheet Portal</p>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav aria-label="Main" className="border-b border-line bg-surface p-2 md:w-52 md:border-r md:border-b-0">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end className={linkClass}>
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
