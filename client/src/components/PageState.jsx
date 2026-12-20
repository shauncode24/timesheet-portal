export function Loading({ label = 'Loading…' }) {
  return (
    <p role="status" className="p-4 text-ink-muted">
      {label}
    </p>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="p-4">
      <p className="mb-3 text-danger">{error.message}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={() => onRetry()}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }) {
  return <p className="p-4 text-ink-muted">{children}</p>;
}
