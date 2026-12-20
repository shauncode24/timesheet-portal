import { env } from '../config/env.js';
import { DayTimesheet } from '../models/DayTimesheet.js';
import { Project } from '../models/Project.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { User } from '../models/User.js';
import { addDays, getDateRange, todayIn, weekStart } from '../utils/dateUtils.js';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { employeeFilter } from './approval.service.js';
import { getDayTypeLookup } from './holiday.service.js';
import { sum, withHours } from './reportQuery.js';

const MISSING_WINDOW_DAYS = 14;

// Working days in the last 14, today included, with no entry. Same rule as compliance.
async function countMissingDays(user, today) {
  const from = addDays(today, 1 - MISSING_WINDOW_DAYS);
  const dates = getDateRange(user.joinDate > from ? user.joinDate : from, today);
  const [dayTypeOf, logged] = await Promise.all([
    getDayTypeLookup(dates),
    TimesheetEntry.distinct('workDate', { employeeId: user._id, workDate: { $in: dates } }),
  ]);
  const loggedDates = new Set(logged);
  return dates.filter((date) => dayTypeOf(date) === 'working' && !loggedDates.has(date)).length;
}

async function getOwnCounts(user, today) {
  const from = weekStart(today);
  const [week, missingDays, rejectedDays] = await Promise.all([
    DayTimesheet.find(
      { employeeId: user._id, workDate: { $gte: from, $lte: addDays(from, 6) } },
      'workDate totalMinutes status',
    ).lean(),
    countMissingDays(user, today),
    DayTimesheet.countDocuments({ employeeId: user._id, status: DAY_STATUS.REJECTED }),
  ]);
  const todayRecord = week.find((day) => day.workDate === today);

  return {
    today: {
      date: today,
      status: todayRecord?.status ?? DAY_STATUS.DRAFT,
      ...withHours(todayRecord?.totalMinutes ?? 0),
    },
    week: { from, ...withHours(sum(week, (day) => day.totalMinutes)) },
    missingDays,
    rejectedDays,
  };
}

// FR 4.9: each role adds to the counts of the one before.
export async function getDashboard(user, today = todayIn(env.ORG_TIMEZONE)) {
  const counts = await getOwnCounts(user, today);
  if (user.role === 'employee') return counts;

  counts.awaitingApproval = await DayTimesheet.countDocuments({
    status: DAY_STATUS.SUBMITTED,
    employeeId: await employeeFilter(user),
  });
  if (user.role === 'manager') return counts;

  const [activeEmployees, activeProjects] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Project.countDocuments({ status: 'active' }),
  ]);
  return { ...counts, activeEmployees, activeProjects };
}
