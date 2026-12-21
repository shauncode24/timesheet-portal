const LABELS = { draft: 'Draft', submitted: 'Submitted', approved: 'Approved', rejected: 'Rejected' };

export default function StatusBadge({ status, children }) {
  return <span className={`badge badge-${status}`}>{children ?? LABELS[status]}</span>;
}