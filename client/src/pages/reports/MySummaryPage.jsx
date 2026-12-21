import { useQuery } from '@tanstack/react-query';
import { Fragment, useRef, useState } from 'react';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import { QuickRanges, RangeFields } from '../../components/DateRangePicker.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import ShareBar from '../../components/ShareBar.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusFilter, { ALL_STATUSES, statusPhrase } from '../../components/StatusFilter.jsx';
import { formatDate } from '../../utils/dates.js';
import { QUICK_RANGES, rangeError } from '../../utils/ranges.js';
import DailyBars from './DailyBars.jsx';
import ShareChart, { PROJECT_TONES } from './ShareChart.jsx';

const thisMonth = QUICK_RANGES.find((range) => range.key === 'thisMonth');
const shortDate = (date) => formatDate(date, { month: 'short', day: 'numeric' });
const fixed = (hours) => Number(hours).toFixed(2);

function ProjectTable({ projects }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Hours by project and task</caption>
        <thead className="border-b border-line">
          <tr>
            <th scope="col">Project / task</th>
            <th scope="col">Hours</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {projects.map((project, index) => {
            const [tone, taskTone] = PROJECT_TONES[index % PROJECT_TONES.length];
            return (
              <Fragment key={project.projectId}>
                <tr className="border-b border-line/70 font-semibold">
                  <th scope="row">
                    {project.code} · {project.name}
                  </th>
                  <td>{fixed(project.hours)}</td>
                  <td>
                    <ShareBar share={project.share} tone={tone} />
                  </td>
                </tr>
                {project.byTask.map((task) => (
                  <tr key={task.taskId} className="border-b border-line/70 last:border-b-0">
                    <th scope="row" className="pl-6 font-normal">
                      {task.name}
                    </th>
                    <td>{fixed(task.hours)}</td>
                    <td>
                      <ShareBar share={task.share} tone={taskTone} />
                    </td>
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function MySummaryPage() {
  const [range, setRange] = useState(() => thisMonth.get());
  const [status, setStatus] = useState(ALL_STATUSES);
  const fromRef = useRef(null);
  const valid = !rangeError(range);
  const filters = { ...range, status };

  const report = useQuery({
    queryKey: ['reports', 'me', filters],
    queryFn: () => fetchReport('me/summary', filters),
    enabled: valid,
  });
  const data = report.data;

  return (
    <section className="space-y-5">
      <PageHeader title="My summary" subtitle={`Your own hours across projects · ${statusPhrase(status)}`}>
        <QuickRanges value={range} onChange={setRange} onCustom={() => fromRef.current?.focus()} />
        <CsvExportButton
          path="me/summary"
          filters={filters}
          filename={`my-summary_${range.from}_${range.to}.csv`}
          disabled={!valid || !data?.byProject.length}
        />
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3">
        <RangeFields value={range} onChange={setRange} fromRef={fromRef} />
        <StatusFilter value={status} onChange={setStatus} />
      </div>

      {valid && report.isPending && <Loading />}
      {valid && report.error && <ErrorState error={report.error} onRetry={report.refetch} />}
      {valid && data && data.byProject.length === 0 && (
        <EmptyState>No time logged in this range.</EmptyState>
      )}
      {valid && data && data.byProject.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total hours"
              value={`${data.totals.hours} h`}
              note={`${shortDate(range.from)} to ${shortDate(range.to)}`}
            />
            <StatCard
              label="Days logged"
              value={data.totals.daysLogged}
              note={`Avg ${(data.totals.hours / data.totals.daysLogged).toFixed(2)} h per day`}
            />
            <StatCard
              label="Projects"
              value={data.byProject.length}
              note={`${data.byProject[0].code} leads`}
            />
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
            <ProjectTable projects={data.byProject} />
            <div className="space-y-5">
              <div className="card">
                <h2 className="eyebrow mb-4">Share by project</h2>
                <ShareChart projects={data.byProject} />
              </div>
              <div className="card">
                <h2 className="eyebrow mb-4">Daily hours</h2>
                <DailyBars byDay={data.byDay} from={range.from} to={range.to} />
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
