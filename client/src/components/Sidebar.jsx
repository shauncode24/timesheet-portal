import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { navFor } from '../routes/navigation.js';
import Icon from './icons.jsx';

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const initials = (name) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/*
 * On a wide screen: a column that can fold to an icon rail (`collapsed`). On a narrow one: a top
 * bar whose menu button opens the links. The rail is only a desktop idea, so a narrow screen
 * always shows full labels.
 */
export default function Sidebar({ user, collapsed, onToggle, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const groups = navFor(user.role);

  // Following a link closes the mobile menu.
  useEffect(() => setMenuOpen(false), [pathname]);

  const label = collapsed ? 'md:sr-only' : '';
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-md px-3 py-1.5 text-sm ${collapsed ? 'md:justify-center md:px-0 md:py-2' : ''} ${
      isActive ? 'bg-surface-muted font-semibold text-accent' : 'text-ink-muted hover:bg-surface-muted'
    }`;

  return (
    <aside
      className={`flex flex-col border-b border-line bg-sidebar px-3 py-3 transition-[width] duration-200 md:sticky md:top-0 md:h-screen md:shrink-0 md:border-r md:border-b-0 md:py-6 ${
        collapsed ? 'md:w-16 md:px-2' : 'md:w-[12.25rem]'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-1 ${
          collapsed ? 'md:flex-col md:px-0' : 'md:px-3'
        }`}
      >
        <Link
          to="/dashboard"
          className="font-serif leading-[1.1] font-semibold text-accent"
          aria-label="TimeSheet Portal, dashboard"
        >
          <span className={`text-xl md:text-[1.45rem] ${collapsed ? 'md:hidden' : ''}`}>
            <span className="md:block">TimeSheet</span>
            <span className="hidden md:block">Portal</span>
            <span className="md:hidden"> Portal</span>
          </span>
          {collapsed && <span className="hidden text-xl md:inline">TP</span>}
        </Link>

        <button
          type="button"
          className="btn !p-2 md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="sidebar-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} />
        </button>
        <button
          type="button"
          className="hidden rounded-md p-1.5 text-ink-muted hover:bg-surface-muted md:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          aria-controls="sidebar-nav"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggle}
        >
          <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} className="size-4" />
        </button>
      </div>

      <div id="sidebar-nav" className={`min-h-0 flex-1 flex-col ${menuOpen ? 'flex' : 'hidden md:flex'}`}>
        <nav aria-label="Main" className="mt-4 flex-1 overflow-y-auto md:mt-6">
          {groups.map((group) => (
            <div key={group.id}>
              {group.label && (
                <>
                  <p className={`nav-section ${collapsed ? 'md:sr-only' : ''}`}>{group.label}</p>
                  {collapsed && <hr className="mx-2 my-2 hidden border-line md:block" />}
                </>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={linkClass}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon name={item.icon} />
                      <span className={label}>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={`mt-4 border-t border-line pt-4 text-sm ${collapsed ? 'md:px-0' : 'px-3'}`}>
          <Link
            to="/profile"
            className={`flex items-center gap-3 ${collapsed ? 'md:justify-center' : ''}`}
            title={collapsed ? `${user.name}, ${capitalise(user.role)}` : undefined}
          >
            <span
              className={`hidden size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent ${
                collapsed ? 'md:flex' : ''
              }`}
              aria-hidden="true"
            >
              {initials(user.name)}
            </span>
            <span className={`min-w-0 ${collapsed ? 'md:sr-only' : ''}`}>
              <span className="block truncate font-semibold">{user.name}</span>
              <span className="block truncate text-ink-muted">
                {capitalise(user.role)}
                {user.department && ` · ${user.department}`}
              </span>
            </span>
          </Link>
          <button
            type="button"
            className={`mt-2 flex items-center gap-2 text-xs text-ink-muted hover:text-ink ${
              collapsed ? 'md:mx-auto md:rounded-md md:p-2 md:hover:bg-surface-muted' : 'underline'
            }`}
            onClick={onLogout}
            title={collapsed ? 'Log out' : undefined}
          >
            <Icon name="logout" className={collapsed ? 'hidden size-5 md:block' : 'hidden'} />
            <span className={collapsed ? 'md:sr-only' : ''}>Log out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
