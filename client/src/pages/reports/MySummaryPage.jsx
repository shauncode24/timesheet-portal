import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import DateRangePicker from '../../components/DateRangePicker.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import StatusFilter, { ALL_STATUSES } from '../../components/StatusFilter.jsx';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';
import DailyBars from './DailyBars.jsx';
import ShareChart from './ShareChart.jsx';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');

function ProjectTable({ projects }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Hours by project and task</caption>
        <thead className="border-b border-line text-ink-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Project and task
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Hours
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Share
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {projects.map((project) => (
            <Fragment key={project.projectId}>
              <tr className="border-t border-line font-semibold">
                <th scope="row" className="px-3 py-2">
                  {project.code} · {project.name}
                </th>
                <td className="px-3 py-2 text-right">{project.hours}</td>
                <td className="px-3 py-2 text-right">{project.share}%</td>
              </tr>
              {project.byTask.map((task) => (
                <tr key={task.taskId} className="text-ink-muted">
                  <th scope="row" className="py-1 pr-3 pl-8 font-normal">
                    {task.name}
                  </th>
                  <td className="px-3 py-1 text-right">{task.hours}</td>
                  <td className="px-3 py-1 text-right">{task.share}%</td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MySummaryPage() {
  const [range, setRange] = useState(() => thisMonth.get());
  const [status, setStatus] = useState(ALL_STATUSES);
  const valid = !rangeError(range);
  const filters = { ...range, status };

  const report = useQuery({
    queryKey: ['reports', 'me', filters],
    queryFn: () => fetchReport('me/summary', filters),
    enabled: valid,
  });

  return (
    <section className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">My summary</h1>
        <CsvExportButton
          path="me/summary"
          filters={filters}
          filename={`my-summary_${range.from}_${range.to}.csv`}
          disabled={!valid || !report.data?.byProject.length}
        />
      </div>

      <div className="card space-y-3">
        <DateRangePicker value={range} onChange={setRange} />
        <StatusFilter value={status} onChange={setStatus} />
      </div>

      {valid && report.isPending && <Loading />}
      {valid && report.error && <ErrorState error={report.error} onRetry={report.refetch} />}
      {valid && report.data && report.data.byProject.length === 0 && (
        <EmptyState>No time logged in this range.</EmptyState>
      )}
      {valid && report.data && report.data.byProject.length > 0 && (
        <>
          <p className="card">
            <span className="text-2xl font-semibold">{report.data.totals.hours} hours</span>
            <span className="text-ink-muted"> over {report.data.totals.daysLogged} day(s)</span>
          </p>
          <div className="card">
            <h2 className="mb-2 font-semibold">Share by project</h2>
            <ShareChart projects={report.data.byProject} />
          </div>
          <ProjectTable projects={report.data.byProject} />
          <div className="card">
            <h2 className="mb-2 font-semibold">Hours per day</h2>
            <DailyBars byDay={report.data.byDay} from={range.from} to={range.to} />
            <p className="text-xs text-ink-muted">Dashed line: 8 hours</p>
          </div>
        </>
      )}
    </section>
  );
}
