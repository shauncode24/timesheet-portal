import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import {
  aggregateEntries,
  assertValidRange,
  groupBy,
  lookupById,
  sum,
  withHours,
} from './reportQuery.js';

const percentage = (part, whole) => Math.round((part / whole) * 10000) / 100;

// FR-R1: one employee's minutes by project, by task and by day.
export async function getMySummary(employeeId, { from, to, status }) {
  assertValidRange(from, to);

  const [{ byTask, byDay }] = await aggregateEntries(
    { employeeId, workDate: { $gte: from, $lte: to } },
    status,
    [
      {
        $facet: {
          byTask: [
            {
              $group: {
                _id: { projectId: '$projectId', taskId: '$taskId' },
                minutes: { $sum: '$minutes' },
              },
            },
          ],
          byDay: [
            { $group: { _id: '$workDate', minutes: { $sum: '$minutes' } } },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ],
  );

  const [projectOf, taskOf] = await Promise.all([
    lookupById(Project, byTask.map((row) => row._id.projectId), 'code name'),
    lookupById(Task, byTask.map((row) => row._id.taskId), 'name'),
  ]);
  const total = sum(byTask, (row) => row.minutes);
  const projects = groupBy(byTask, (row) => String(row._id.projectId));

  const byProject = [...projects].map(([projectId, rows]) => {
    const minutes = sum(rows, (row) => row.minutes);
    const { code, name } = projectOf(projectId);
    return {
      projectId,
      code,
      name,
      ...withHours(minutes),
      share: percentage(minutes, total),
      byTask: rows
        .map((row) => ({
          taskId: row._id.taskId,
          name: taskOf(row._id.taskId).name,
          ...withHours(row.minutes),
          share: percentage(row.minutes, total),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  });

  return {
    from,
    to,
    totals: { ...withHours(total), daysLogged: byDay.length },
    byProject: byProject.sort((a, b) => a.code.localeCompare(b.code)),
    byDay: byDay.map((row) => ({ date: row._id, ...withHours(row.minutes) })),
  };
}

export const mySummaryCsv = (summary) => [
  ['Project', 'Task', 'Hours', 'Share %'],
  ...summary.byProject.flatMap((project) =>
    project.byTask.map((task) => [project.name, task.name, task.hours, task.share]),
  ),
];
