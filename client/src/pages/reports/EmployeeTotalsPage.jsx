import TotalsReport, { Breakdown } from './TotalsReport.jsx';

const column = (key, label) => ({ key, label, sortValue: (row) => row[key] });

const COLUMNS = [
  column('employeeCode', 'Code'),
  column('name', 'Name'),
  column('hours', 'Total hours'),
  column('daysLogged', 'Days logged'),
  column('averageHours', 'Average per day'),
];

export default function EmployeeTotalsPage() {
  return (
    <TotalsReport
      title="Employee totals"
      path="employees"
      columns={COLUMNS}
      rowKey={(row) => row.employeeId}
      detailTitle={(row) => row.name}
      renderDetail={(row) => (
        <Breakdown
          title="By project"
          items={row.byProject}
          labelOf={(project) => `${project.code} · ${project.name}`}
        />
      )}
    />
  );
}
