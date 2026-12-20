import { env } from '../../src/config/env.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { addDays, isWeekend, todayIn } from '../../src/utils/dateUtils.js';

export const today = () => todayIn(env.ORG_TIMEZONE);

// The latest date before today that is (or is not) a weekend, so tests pass on any day.
export function recentDate({ weekend = false, skip = 0 } = {}) {
  let found = 0;
  for (let date = addDays(today(), -1); ; date = addDays(date, -1)) {
    if (isWeekend(date) === weekend) {
      if (found === skip) return date;
      found += 1;
    }
  }
}

let sequence = 0;

export async function createProject(members, overrides = {}) {
  sequence += 1;
  const project = await Project.create({
    code: `PRJ${sequence}`,
    name: `Project ${sequence}`,
    startDate: '2020-01-01',
    memberIds: members.map((member) => member._id),
    ...overrides,
  });
  const task = await Task.create({ projectId: project._id, name: 'Development' });
  return { project, task };
}

export const createTasks = (project, count) =>
  Task.create(
    Array.from({ length: count }, (_, index) => ({
      projectId: project._id,
      name: `Task ${index + 1}`,
    })),
  );

export const dayOf = (user, workDate) =>
  DayTimesheet.findOne({ employeeId: user._id, workDate }).lean();

export async function entrySum(user, workDate) {
  const entries = await TimesheetEntry.find({ employeeId: user._id, workDate }).lean();
  return entries.reduce((sum, entry) => sum + entry.minutes, 0);
}
