import { useQuery } from '@tanstack/react-query';
import { fetchProjects } from '../../api/projects.js';
import { PROJECT_STATUS_LABELS } from '../../utils/projectStatus.js';
import TotalsReport, { BreakdownCard } from './TotalsReport.jsx';

const fixed = (value) => Number(value).toFixed(2);

export default function ProjectTotalsPage() {
  // The report rows carry no status, so it is looked up from the project list.
  const projects = useQuery({
    queryKey: ['projects', 'all'],
    queryFn: () => fetchProjects({ limit: 100 }),
  });
  const statusOf = new Map((projects.data?.items ?? []).map((project) => [project._id, project.status]));

  const columns = [
    { key: 'code', label: 'Code', sortValue: (row) => row.code },
    { key: 'name', label: 'Project', sortValue: (row) => row.name },
    { key: 'hours', label: 'Total hours', sortValue: (row) => row.hours, render: (row) => fixed(row.hours) },
    { key: 'contributors', label: 'Contributors', sortValue: (row) => row.contributors },
    {
      key: 'status',
      label: 'Status',
      render: (row) => {
        const status = statusOf.get(row.projectId);
        return status ? (
          <span className={`badge badge-${status}`}>{PROJECT_STATUS_LABELS[status]}</span>
        ) : (
          '—'
        );
      },
    },
  ];

  return (
    <TotalsReport
      title="Project totals"
      about="Hours per project across all employees"
      path="projects"
      columns={columns}
      rowKey={(row) => row.projectId}
      renderDetail={(row) => (
        <div className="grid gap-5 lg:grid-cols-2">
          <BreakdownCard
            title={`${row.code} · By employee`}
            head={['Employee', 'Hours']}
            rows={row.byEmployee.map((employee) => [employee.name, fixed(employee.hours)])}
          />
          <BreakdownCard
            title={`${row.code} · By task`}
            head={['Task', 'Hours']}
            rows={row.byTask.map((task) => [task.name, fixed(task.hours)])}
          />
        </div>
      )}
    />
  );
}
