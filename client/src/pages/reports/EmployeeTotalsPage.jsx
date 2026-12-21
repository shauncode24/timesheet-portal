import ShareBar from '../../components/ShareBar.jsx';
import TotalsReport, { BreakdownCard } from './TotalsReport.jsx';
import { PROJECT_TONES } from './ShareChart.jsx';

const fixed = (value) => Number(value).toFixed(2);

const COLUMNS = [
  {
    key: 'name',
    label: 'Employee',
    sortValue: (row) => row.name,
    render: (row) => (
      <>
        <strong className="block">{row.name}</strong>
        <span className="text-ink-muted">{row.employeeCode}</span>
      </>
    ),
  },
  { key: 'hours', label: 'Total hours', sortValue: (row) => row.hours, render: (row) => fixed(row.hours) },
  { key: 'daysLogged', label: 'Days logged', sortValue: (row) => row.daysLogged },
  {
    key: 'averageHours',
    label: 'Avg / day',
    sortValue: (row) => row.averageHours,
    render: (row) => fixed(row.averageHours),
  },
  {
    key: 'projects',
    label: 'Projects',
    render: (row) => row.byProject.map((project) => `${project.code} ${project.hours.toFixed(1)}`).join(' · '),
  },
];

export default function EmployeeTotalsPage() {
  return (
    <TotalsReport
      title="Employee totals"
      about="Hours per employee across all projects"
      path="employees"
      columns={COLUMNS}
      rowKey={(row) => row.employeeId}
      renderDetail={(row) => (
        <BreakdownCard
          title={`${row.name} · Project breakdown`}
          head={['Project', 'Hours', 'Share']}
          rows={row.byProject.map((project, index) => [
            `${project.code} · ${project.name}`,
            fixed(project.hours),
            <ShareBar
              key={project.projectId}
              share={Math.round((project.hours / row.hours) * 100)}
              tone={PROJECT_TONES[index % PROJECT_TONES.length][0]}
            />,
          ])}
        />
      )}
    />
  );
}
