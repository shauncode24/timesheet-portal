import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { formatDate } from '../../utils/dates.js';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');
const shortDate = (date) => formatDate(date, { day: '2-digit', month: 'short' });

const Chips = ({ items, tone }) =>
  items.length === 0 ? (
    '—'
  ) : (
    <span className="flex flex-wrap gap-1.5">
      {items.map((label) => (
        <span key={label} className={`badge badge-${tone}`}>{label}</span>
      ))}
    </span>
  );

const COLUMNS = [
  { key: 'name', label: 'Employee', sortValue: (r) => r.name, render: (r) => <strong>{r.name}</strong> },
  { key: 'missing', label: 'Missing days', sortValue: (r) => r.missing.length,
    render: (r) => <Chips tone="missing" items={r.missing.map(shortDate)} /> },
  { key: 'under', label: 'Under 8 h', sortValue: (r) => r.under.length,
    render: (r) => <Chips tone="draft" items={r.under.map((d) => `${shortDate(d.date)} · ${d.hours.toFixed(1)} h`)} /> },
];

const Summary = ({ label, value, note }) => (
  <div className="card">
    <p className="text-ink-muted">{label}</p>
    <p className="font-serif text-[2.2rem] leading-tight font-semibold">{value}</p>
    <p className="text-ink-muted">{note}</p>
  </div>
);

export default function CompliancePage() {
  const [range, setRange] = useState(() => thisMonth.get());
  const valid = !rangeError(range);
  const report = useQuery({
    queryKey: ['reports', 'compliance', range],
    queryFn: () => fetchReport('compliance', range),
    enabled: valid,
  });
  const rows = report.data?.rows ?? [];
  const missing = rows.reduce((total, row) => total + row.missing.length, 0);
  const under = rows.reduce((total, row) => total + row.under.length, 0);
  const error = rangeError(range);

  return (
    <section className="space-y-5">
      <PageHeader title="Compliance" subtitle="Working days that are missing or under 8 hours" />
      <div className="flex flex-wrap gap-3">
        <FormField label="From">
          <input type="date" className="input" value={range.from}
            onChange={(e) => setRange({ ...range, from: e.target.value })} />
        </FormField>
        <FormField label="To" error={error ?? undefined}>
          <input type="date" className="input" value={range.to}
            onChange={(e) => setRange({ ...range, to: e.target.value })} />
        </FormField>
      </div>

      {report.data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Summary label="Employees flagged" value={rows.length} note="with missing or short days" />
          <Summary label="Missing days" value={missing} note="No entries on a working day" />
          <Summary label="Under 8 h days" value={under} note="Below the minimum" />
        </div>
      )}

      {valid && (
        <DataTable
          caption="Employees with missing or short days"
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.employeeId}
          isLoading={report.isPending}
          error={report.error}
          onRetry={report.refetch}
          emptyMessage="Nobody has missing or short days in this range."
        />
      )}
      <p className="text-ink-muted">Weekends, holidays and future dates are never flagged.</p>
    </section>
  );
}