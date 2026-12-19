import { useHealth } from '../hooks/useHealth.js';

export default function HomePage() {
  const { data, error, isPending, isFetching, refetch } = useHealth();

  return (
    <section className="max-w-md rounded-lg border border-line bg-surface p-4">
      <h1 className="mb-3 text-lg font-semibold">System status</h1>

      {isPending && <p className="text-ink-muted">Checking the server…</p>}

      {error && (
        <div role="alert">
          <p className="mb-3 text-danger">{error.message}</p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-md bg-accent px-4 py-2 text-accent-contrast disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      )}

      {data && !error && (
        <p className={data.status === 'ok' ? 'text-success' : 'text-warning'}>
          API reachable, database {data.database}.
        </p>
      )}
    </section>
  );
}
