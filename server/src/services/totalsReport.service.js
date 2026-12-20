import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { minutesToHours } from '../utils/minutes.js';
import {
  MANAGER_STATUSES,
  aggregateEntries,
  assertValidRange,
  groupBy,
  lookupById,
  sum,
  withHours,
} from './reportQuery.js';

const byName = (a, b) => a.name.localeCompare(b.name);
const byCode = (a, b) => a.code.localeCompare(b.code);

/*
 * Minutes per employee, project, task and date: detailed enough to roll up into both totals
 * reports. Also returns name lookups for everything that appears.
 */
async function loadTotals({ from, to, status = MANAGER_STATUSES }) {
  assertValidRange(from, to);
  const grouped = await aggregateEntries({ workDate: { $gte: from, $lte: to } }, status, [
    {
      $group: {
        _id: {
          employeeId: '$employeeId',
          projectId: '$projectId',
          taskId: '$taskId',
          workDate: '$workDate',
        },
        minutes: { $sum: '$minutes' },
      },
    },
  ]);
  const rows = grouped.map(({ _id, minutes }) => ({
    employeeId: String(_id.employeeId),
    projectId: String(_id.projectId),
    taskId: String(_id.taskId),
    workDate: _id.workDate,
    minutes,
  }));

  const ids = (field) => [...new Set(rows.map((row) => row[field]))];
  const [employeeOf, projectOf, taskOf] = await Promise.all([
    lookupById(User, ids('employeeId'), 'name employeeCode'),
    lookupById(Project, ids('projectId'), 'name code'),
    lookupById(Task, ids('taskId'), 'name'),
  ]);
  return { rows, employeeOf, projectOf, taskOf };
}

const minutesOf = (rows) => sum(rows, (row) => row.minutes);
const breakdown = (rows, field, describe) =>
  [...groupBy(rows, (row) => row[field])].map(([id, group]) => ({
    ...describe(id),
    ...withHours(minutesOf(group)),
  }));

// FR-R3
export async function getEmployeeTotals(query) {
  const { rows, employeeOf, projectOf } = await loadTotals(query);
  const describeProject = (id) => ({
    projectId: id,
    code: projectOf(id).code,
    name: projectOf(id).name,
  });

  const employees = [...groupBy(rows, (row) => row.employeeId)].map(([employeeId, group]) => {
    const minutes = minutesOf(group);
    const daysLogged = new Set(group.map((row) => row.workDate)).size;
    const average = Math.round(minutes / daysLogged);
    const { name, employeeCode } = employeeOf(employeeId);
    return {
      employeeId,
      name,
      employeeCode,
      ...withHours(minutes),
      daysLogged,
      averageMinutes: average,
      averageHours: minutesToHours(average),
      byProject: breakdown(group, 'projectId', describeProject).sort(byCode),
    };
  });

  const totals = withHours(minutesOf(rows));
  return { from: query.from, to: query.to, rows: employees.sort(byName), totals };
}

// FR-R4
export async function getProjectTotals(query) {
  const { rows, employeeOf, projectOf, taskOf } = await loadTotals(query);
  const describeEmployee = (id) => ({
    employeeId: id,
    name: employeeOf(id).name,
    employeeCode: employeeOf(id).employeeCode,
  });
  const describeTask = (id) => ({ taskId: id, name: taskOf(id).name });

  const projects = [...groupBy(rows, (row) => row.projectId)].map(([projectId, group]) => {
    const { code, name } = projectOf(projectId);
    const byEmployee = breakdown(group, 'employeeId', describeEmployee).sort(byName);
    return {
      projectId,
      code,
      name,
      ...withHours(minutesOf(group)),
      contributors: byEmployee.length,
      byEmployee,
      byTask: breakdown(group, 'taskId', describeTask).sort(byName),
    };
  });

  const totals = withHours(minutesOf(rows));
  return { from: query.from, to: query.to, rows: projects.sort(byCode), totals };
}

export const employeeTotalsCsv = (report) => [
  ['Employee code', 'Name', 'Total hours', 'Days logged', 'Average hours'],
  ...report.rows.map((row) => [
    row.employeeCode,
    row.name,
    row.hours,
    row.daysLogged,
    row.averageHours,
  ]),
];

export const projectTotalsCsv = (report) => [
  ['Project code', 'Name', 'Total hours', 'Contributors'],
  ...report.rows.map((row) => [row.code, row.name, row.hours, row.contributors]),
];
