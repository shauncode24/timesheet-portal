import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import DataTable from '../../components/DataTable.jsx';
import DateRangePicker from '../../components/DateRangePicker.jsx';
import Modal from '../../components/Modal.jsx';
import StatusFilter, { COUNTED_STATUSES } from '../../components/StatusFilter.jsx';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');

export function Breakdown({ title, items, labelOf }) {
  return (
    <div className="mb-4">
      <h3 className="mb-1 font-semibold">{title}</h3>
      <ul className="divide-y divide-line text-sm">
        {items.map((item) => (
          <li key={labelOf(item)} className="flex justify-between gap-3 py-1">
            <span>{labelOf(item)}</span>
            <span className="tabular-nums">{item.hours} h</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The frame shared by the employee and project totals: filters, table, CSV and a detail drawer.
export default function TotalsReport({ title, path, columns, rowKey, detailTitle, renderDetail }) {
  const [range, setRange] = useState(() => thisMonth.get());
  const [status, setStatus] = useState(COUNTED_STATUSES);
  const [open, setOpen] = useState(null);
  const valid = !rangeError(range);
  const filters = { ...range, status };

  const report = useQuery({
    queryKey: ['reports', path, filters],
    queryFn: () => fetchReport(path, filters),
    enabled: valid,
  });

  const allColumns = [
    ...columns,
    {
      key: 'details',
      label: 'Details',
      render: (row) => (
        <button
          type="button"
          className="btn"
          onClick={() => setOpen(row)}
          aria-label={`Details for ${row.name}`}
        >
          View
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">{title}</h1>
        <CsvExportButton
          path={path}
          filters={filters}
          filename={`${path}_${range.from}_${range.to}.csv`}
          disabled={!valid || !report.data?.rows.length}
        />
      </div>

      <div className="card space-y-3">
        <DateRangePicker value={range} onChange={setRange} />
        <StatusFilter value={status} onChange={setStatus} />
      </div>

      {valid && (
        <>
          {report.data && (
            <p className="text-sm text-ink-muted">Total: {report.data.totals.hours} hours</p>
          )}
          <DataTable
            caption={title}
            columns={allColumns}
            rows={report.data?.rows ?? []}
            rowKey={rowKey}
            isLoading={report.isPending}
            error={report.error}
            onRetry={report.refetch}
            emptyMessage="No time logged in this range."
          />
        </>
      )}

      {open && (
        <Modal title={detailTitle(open)} onClose={() => setOpen(null)} variant="drawer">
          {renderDetail(open)}
        </Modal>
      )}
    </section>
  );
}
