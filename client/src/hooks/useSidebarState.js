import { useCallback, useState } from 'react';

const KEY = 'timesheet.sidebar';

// Whether the sidebar is collapsed to icons. Remembered between visits, if storage allows.
export function useSidebarState() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(KEY) === 'collapsed';
    } catch {
      return false;
    }
  });

  const toggle = useCallback(() => {
    setCollapsed((current) => {
      try {
        localStorage.setItem(KEY, current ? 'expanded' : 'collapsed');
      } catch {
        // Not remembered: the choice still applies to this visit.
      }
      return !current;
    });
  }, []);

  return [collapsed, toggle];
}
