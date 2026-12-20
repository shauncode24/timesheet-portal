import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import DataTable from '../../components/DataTable.jsx';
import DateRangePicker from '../../components/DateRangePicker.jsx';
import { formatDate } from '../../utils/dates.js';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');
const shortDate = (date) => formatDate(date, { day: 'numeric', month: 'short' });

function DateList({ items }) {
  if (items.length === 0) return '—';
  return (
    <>
      <span className="font-semibold">{items.length}: </span>
      {items.join(', ')}
    </>
  );
}

const COLUMNS = [
  {
    key: 'name',
    label: 'Employee',
    sortValue: (row) => row.name,
    render: (row) => `${row.name} (${row.employeeCode})`,
  },
  {
    key: 'missing',
    label: 'Missing days',
    sortValue: (row) => row.missing.length,
    render: (row) => <DateList items={row.missing.map(shortDate)} />,
  },
  {
    key: 'under',
    label: 'Under 8 hours',
    sortValue: (row) => row.under.length,
    render: (row) => (
      <DateList items={row.under.map((day) => `${shortDate(day.date)} (${day.hours} h)`)} />
    ),
  },
];

export default function CompliancePage() {
  const [range, setRange] = useState(() => thisMonth.get());
  const valid = !rangeError(range);
  const report = useQuery({
    queryKey: ['reports', 'compliance', range],
    queryFn: () => fetchReport('compliance', range),
    enabled: valid,
  });

  return (
    <section className="space-y-4">
      <h1 className="text-lg font-semibold">Compliance</h1>
      <p className="text-sm text-ink-muted">
        Working days, up to today, with no entry or with less than 8 hours.
      </p>

      <div className="card">
        <DateRangePicker value={range} onChange={setRange} />
      </div>

      {valid && (
        <DataTable
          caption="Employees with missing or short days"
          columns={COLUMNS}
          rows={report.data?.rows ?? []}
          rowKey={(row) => row.employeeId}
          isLoading={report.isPending}
          error={report.error}
          onRetry={report.refetch}
          emptyMessage="Nobody has missing or short days in this range."
        />
      )}
    </section>
  );
}
