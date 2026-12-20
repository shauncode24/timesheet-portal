import { env } from '../config/env.js';
import { DayTimesheet } from '../models/DayTimesheet.js';
import { Project } from '../models/Project.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { User } from '../models/User.js';
import { getCellFlag } from '../utils/cellFlags.js';
import { getMonthDates, todayIn } from '../utils/dateUtils.js';
import { getDayTypeLookup } from './holiday.service.js';
import { MANAGER_STATUSES, sum, withHours } from './reportQuery.js';

const toObjectId = (id) => new TimesheetEntry.base.Types.ObjectId(id);

/*
 * One document per employee, holding each day's total and, when a project is chosen, the
 * part of it on that project.
 */
function monthPipeline(dates, { employeeId, projectId }) {
  return [
    {
      $match: {
        workDate: { $gte: dates[0], $lte: dates.at(-1) },
        ...(employeeId && { employeeId: toObjectId(employeeId) }),
      },
    },
    {
      $group: {
        _id: { employeeId: '$employeeId', workDate: '$workDate' },
        minutes: { $sum: '$minutes' },
        projectMinutes: {
          $sum: projectId
            ? { $cond: [{ $eq: ['$projectId', toObjectId(projectId)] }, '$minutes', 0] }
            : '$minutes',
        },
      },
    },
    {
      $group: {
        _id: '$_id.employeeId',
        days: {
          $push: { date: '$_id.workDate', minutes: '$minutes', projectMinutes: '$projectMinutes' },
        },
        projectTotal: { $sum: '$projectMinutes' },
      },
    },
  ];
}

// Active employees always appear; inactive ones only if they logged time (BR-14).
async function findRowEmployees(totals, { employeeId, projectId, department }) {
  const filter = {
    ...(department && { department }),
    $or: [{ isActive: true }, { _id: { $in: totals.map((row) => row._id) } }],
  };
  if (employeeId) filter._id = employeeId;
  if (projectId) {
    // Only people on the project, or with time on it.
    const project = await Project.findById(projectId, 'memberIds').lean();
    const withTime = totals.filter((row) => row.projectTotal > 0).map((row) => row._id);
    filter.$and = [{ _id: { $in: [...(project?.memberIds ?? []), ...withTime] } }];
  }
  return User.find(filter, 'name employeeCode department joinDate isActive')
    .sort({ name: 1, _id: 1 })
    .lean();
}

// FR-R2
export async function getMonthlyGrid({ month, status = MANAGER_STATUSES, ...filters }) {
  const dates = getMonthDates(month);
  const today = todayIn(env.ORG_TIMEZONE);
  const [totals, dayRecords, dayTypeOf] = await Promise.all([
    TimesheetEntry.aggregate(monthPipeline(dates, filters)),
    DayTimesheet.find(
      { workDate: { $gte: dates[0], $lte: dates.at(-1) } },
      'employeeId workDate status',
    ).lean(),
    getDayTypeLookup(dates),
  ]);
  const employees = await findRowEmployees(totals, filters);

  const byEmployee = new Map(
    totals.map((row) => [String(row._id), new Map(row.days.map((day) => [day.date, day]))]),
  );
  const statusOf = new Map(
    dayRecords.map((day) => [`${day.employeeId}:${day.workDate}`, day.status]),
  );

  const rows = employees.map((employee) => {
    const logged = byEmployee.get(String(employee._id));
    const cells = dates.map((date) => {
      const day = logged?.get(date);
      const dayStatus = statusOf.get(`${employee._id}:${date}`);
      const counted = day && status.includes(dayStatus);
      return {
        date,
        minutes: counted ? day.projectMinutes : 0,
        loggedMinutes: day?.projectMinutes ?? 0,
        status: day ? dayStatus : null,
        flag: getCellFlag({
          date,
          today,
          dayType: dayTypeOf(date),
          minutes: day?.minutes ?? 0,
          status: dayStatus,
          expected: employee.isActive && !(employee.joinDate && date < employee.joinDate),
        }),
      };
    });
    const { _id, name, employeeCode, department } = employee;
    return {
      employee: { _id, name, employeeCode, department },
      cells,
      ...withHours(sum(cells, (cell) => cell.minutes)),
    };
  });

  return {
    month,
    days: dates.map((date) => ({ date, dayType: dayTypeOf(date) })),
    rows,
    columnTotals: dates.map((date, index) => ({
      date,
      ...withHours(sum(rows, (row) => row.cells[index].minutes)),
    })),
    totals: withHours(sum(rows, (row) => row.minutes)),
  };
}

export const monthlyCsv = (grid) => [
  ['Employee code', 'Name', ...grid.days.map((day) => day.date), 'Total'],
  ...grid.rows.map((row) => [
    row.employee.employeeCode,
    row.employee.name,
    ...row.cells.map((cell) => cell.minutes / 60),
    row.hours,
  ]),
];
