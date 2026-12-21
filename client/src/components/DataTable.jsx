import { useState } from 'react';
import { EmptyState, ErrorState, Loading } from './PageState.jsx';

const compare = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true });

function Pagination({ meta, onPageChange }) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line p-3 text-sm">
      <span className="text-ink-muted">
        {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          className="btn"
          aria-label="Previous page"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Next page"
          disabled={meta.page >= pages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          ›
        </button>
      </span>
    </div>
  );
}

/*
 * columns: { key, label, render?(row), sortValue?(row) }. A column with sortValue can be
 * sorted; sorting applies to the rows of the current page.
 */
export default function DataTable({
  caption, columns, rows, rowKey = (row) => row._id, rowClass, onRowClick,
  isLoading, error, onRetry, emptyMessage, meta, onPageChange,
}) {
  const [sort, setSort] = useState(null);

  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;

  const sortColumn = columns.find((column) => column.key === sort?.key);
  const sorted = sortColumn
    ? [...rows].sort(
        (a, b) => sort.direction * compare(sortColumn.sortValue(a), sortColumn.sortValue(b)),
      )
    : rows;

  const toggle = (key) =>
    setSort((current) => ({ key, direction: current?.key === key ? -current.direction : 1 }));

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {rows.length === 0 ? (
        <EmptyState>{emptyMessage}</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-line">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                                        aria-sort={
                      sort?.key === column.key
                        ? sort.direction === 1
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {column.sortValue ? (
                      <button type="button" onClick={() => toggle(column.key)}>
                        {column.label}
                        {sort?.key === column.key && (sort.direction === 1 ? ' ↑' : ' ↓')}
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={`border-b border-line/70 last:border-b-0 ${onRowClick ? 'cursor-pointer' : ''} ${rowClass?.(row) ?? ''}`}
                >
                  {columns.map((column) => (
                    <td key={column.key} className="align-middle">
                      {column.render ? column.render(row) : (row[column.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {meta && meta.total > meta.limit && <Pagination meta={meta} onPageChange={onPageChange} />}
    </div>
  );
}
