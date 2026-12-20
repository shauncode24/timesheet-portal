import TotalsReport, { Breakdown } from './TotalsReport.jsx';

const column = (key, label) => ({ key, label, sortValue: (row) => row[key] });

const COLUMNS = [
  column('code', 'Code'),
  column('name', 'Name'),
  column('hours', 'Total hours'),
  column('contributors', 'Contributors'),
];

export default function ProjectTotalsPage() {
  return (
    <TotalsReport
      title="Project totals"
      path="projects"
      columns={COLUMNS}
      rowKey={(row) => row.projectId}
      detailTitle={(row) => `${row.code} · ${row.name}`}
      renderDetail={(row) => (
        <>
          <Breakdown
            title="By employee"
            items={row.byEmployee}
            labelOf={(employee) => `${employee.name} (${employee.employeeCode})`}
          />
          <Breakdown title="By task" items={row.byTask} labelOf={(task) => task.name} />
        </>
      )}
    />
  );
}
