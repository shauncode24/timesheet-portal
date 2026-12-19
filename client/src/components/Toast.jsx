const TONES = {
  error: 'border-danger text-danger',
  success: 'border-success text-success',
};

export default function Toast({ message, type, onDismiss }) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-md border bg-surface p-3 shadow-md ${TONES[type]}`}
    >
      <p className="text-sm">{message}</p>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="text-ink-muted">
        ×
      </button>
    </div>
  );
}
