// A small bar with the percentage beside it. `tone` is a background class from the theme.
export default function ShareBar({ share: exact, tone = 'bg-accent' }) {
  const share = Math.round(exact);
  return (
    <span className="flex items-center gap-3">
      <span className="h-2 w-32 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${Math.min(share, 100)}%` }} />
      </span>
      <span className="tabular-nums">{share}%</span>
    </span>
  );
}
