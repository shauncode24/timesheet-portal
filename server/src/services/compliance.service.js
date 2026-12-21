import { env } from '../config/env.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { User } from '../models/User.js';
import { getDateRange, todayIn } from '../utils/dateUtils.js';
import { MIN_DAY_MINUTES } from '../utils/minutes.js';
import { getDayTypeLookup } from './holiday.service.js';
import { assertValidRange, withHours } from './reportQuery.js';

/*
 * FR-R5: active employees with working days that have no entry or less than 8 hours. Every
 * status counts as logged. Future days, and days before someone joined, are not expected.
 */
export async function getCompliance({ from, to }, today = todayIn(env.ORG_TIMEZONE)) {
  assertValidRange(from, to);
  const dates = getDateRange(from, to < today ? to : today);
  const dayTypeOf = await getDayTypeLookup(dates);
  const workingDays = dates.filter((date) => dayTypeOf(date) === 'working');

  const [employees, totals] = await Promise.all([
    User.find({ isActive: true }, 'name employeeCode department joinDate')
      .sort({ name: 1, _id: 1 })
      .lean(),
    TimesheetEntry.aggregate([
      { $match: { workDate: { $in: workingDays } } },
      {
        $group: {
          _id: { employeeId: '$employeeId', workDate: '$workDate' },
          minutes: { $sum: '$minutes' },
        },
      },
    ]),
  ]);
  const minutesOn = new Map(
    totals.map(({ _id, minutes }) => [`${_id.employeeId}:${_id.workDate}`, minutes]),
  );

  const rows = employees.flatMap(({ _id, name, employeeCode, department, joinDate }) => {
    const missing = [];
    const under = [];
    for (const date of workingDays) {
      if (joinDate && date < joinDate) continue;
      const minutes = minutesOn.get(`${_id}:${date}`);
      if (minutes === undefined) missing.push(date);
      else if (minutes < MIN_DAY_MINUTES) under.push({ date, ...withHours(minutes) });
    }
    if (missing.length === 0 && under.length === 0) return [];
    return [{ employeeId: _id, name, employeeCode, department, missing, under }];
  });

  return { from, to, activeEmployees: employees.length, rows };
}

const shortDate = (date) => date.slice(5);

export const complianceCsv = (report) => [
  ['Employee code', 'Name', 'Department', 'Missing days', 'Under 8 h days'],
  ...report.rows.map((row) => [
    row.employeeCode,
    row.name,
    row.department,
    row.missing.map(shortDate).join(' '),
    row.under.map((day) => `${shortDate(day.date)} (${day.hours} h)`).join(' '),
  ]),
];
