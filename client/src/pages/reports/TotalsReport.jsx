import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import DataTable from '../../components/DataTable.jsx';
import { QuickRanges, RangeFields } from '../../components/DateRangePicker.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import StatusFilter, { COUNTED_STATUSES, statusPhrase } from '../../components/StatusFilter.jsx';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');

// A card holding a small table: `head` is the column labels, `rows` an array of cell arrays.
export function BreakdownCard({ title, head, rows }) {
  return (
    <div className="card">
      <h2 className="eyebrow mb-3">{title}</h2>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{title}</caption>
        <thead className="border-b border-line">
          <tr>
            {head.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((cells, index) => (
            <tr key={index} className="border-b border-line/70 last:border-b-0">
              {cells.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/*
 * The frame shared by the employee and project totals: ranges, filters, the table, and a
 * breakdown of the selected row (the first one until another is chosen) underneath.
 */
export default function TotalsReport({ title, about, path, columns, rowKey, renderDetail }) {
  const [range, setRange] = useState(() => thisMonth.get());
  const [status, setStatus] = useState(COUNTED_STATUSES);
  const [selectedKey, setSelectedKey] = useState(null);
  const fromRef = useRef(null);
  const valid = !rangeError(range);
  const filters = { ...range, status };

  const report = useQuery({
    queryKey: ['reports', path, filters],
    queryFn: () => fetchReport(path, filters),
    enabled: valid,
  });
  const rows = report.data?.rows ?? [];
  const selected = rows.find((row) => rowKey(row) === selectedKey) ?? rows[0];

  return (
    <section className="space-y-5">
      <PageHeader title={title} subtitle={`${about} · ${statusPhrase(status)}`}>
        <QuickRanges value={range} onChange={setRange} onCustom={() => fromRef.current?.focus()} />
        <CsvExportButton
          path={path}
          filters={filters}
          filename={`${path}_${range.from}_${range.to}.csv`}
          disabled={!valid || !rows.length}
        />
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3">
        <RangeFields value={range} onChange={setRange} fromRef={fromRef} />
        <StatusFilter value={status} onChange={setStatus} />
      </div>

      {valid && (
        <>
          <DataTable
            caption={title}
            columns={columns}
            rows={rows}
            rowKey={rowKey}
            rowClass={(row) => (selected && rowKey(row) === rowKey(selected) ? 'bg-accent-soft' : '')}
            onRowClick={(row) => setSelectedKey(rowKey(row))}
            isLoading={report.isPending}
            error={report.error}
            onRetry={report.refetch}
            emptyMessage="No time logged in this range."
          />
          {selected && renderDetail(selected)}
        </>
      )}
    </section>
  );
}
