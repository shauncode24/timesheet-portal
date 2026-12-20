const STYLES = {
  draft: { label: 'Draft', className: 'border-line text-ink-muted' },
  submitted: { label: 'Submitted', className: 'border-warning text-warning' },
  approved: { label: 'Approved', className: 'border-success text-success' },
  rejected: { label: 'Rejected', className: 'border-danger text-danger' },
};

export default function StatusBadge({ status }) {
  const { label, className } = STYLES[status];
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-xs ${className}`}>
      {label}
    </span>
  );
}
