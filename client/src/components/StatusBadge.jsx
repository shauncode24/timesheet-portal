const LABELS = { draft: 'Draft', submitted: 'Submitted', approved: 'Approved', rejected: 'Rejected' };

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{LABELS[status]}</span>;
}