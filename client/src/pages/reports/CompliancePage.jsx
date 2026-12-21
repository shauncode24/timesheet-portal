import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import DataTable from '../../components/DataTable.jsx';
import { RangeFields } from '../../components/DateRangePicker.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import StatCard from '../../components/StatCard.jsx';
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
  { key: 'name', label: 'Employee', sortValue: (r) => r.name, render: (r) => <strong className="whitespace-nowrap">{r.name}</strong> },
  { key: 'missing', label: 'Missing days', sortValue: (r) => r.missing.length,
    render: (r) => <Chips tone="missing" items={r.missing.map(shortDate)} /> },
  { key: 'under', label: 'Under 8 h', sortValue: (r) => r.under.length,
    render: (r) => <Chips tone="draft" items={r.under.map((d) => `${shortDate(d.date)} · ${d.hours.toFixed(1)} h`)} /> },
];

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

  return (
    <section className="space-y-5">
      <PageHeader title="Compliance" subtitle="Working days that are missing or under 8 hours">
        <CsvExportButton
          path="compliance"
          filters={range}
          filename={`compliance_${range.from}_${range.to}.csv`}
          disabled={!valid || !rows.length}
        />
      </PageHeader>
      <div className="flex flex-wrap items-end gap-3">
        <RangeFields value={range} onChange={setRange} />
      </div>

      {report.data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Employees flagged"
            value={rows.length}
            note={
              report.data.activeEmployees === undefined
                ? 'with missing or short days'
                : `of ${report.data.activeEmployees} active`
            }
          />
          <StatCard label="Missing days" value={missing} note="No entries on a working day" />
          <StatCard label="Under 8 h days" value={under} note="Below the minimum" />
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