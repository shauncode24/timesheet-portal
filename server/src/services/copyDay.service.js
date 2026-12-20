import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { addDays, getDateRange } from '../utils/dateUtils.js';
import { assertDayEditable } from './dayCounter.service.js';
import { getDateError } from './entryRules.js';
import { getDayTypeLookup } from './holiday.service.js';
import { createEntry, getEntries } from './timesheet.service.js';

// Far longer than any run of weekends and holidays.
const LOOKBACK_DAYS = 31;

export async function findPreviousWorkingDay(date) {
  const dates = getDateRange(addDays(date, -LOOKBACK_DAYS), addDays(date, -1));
  const dayTypeOf = await getDayTypeLookup(dates);
  return dates.findLast((candidate) => dayTypeOf(candidate) === 'working');
}

/*
 * FR-S8. Each entry is created like any other, so BR-01 to 10 and 17 apply to it. One that
 * breaks a rule is skipped and reported; the rest are still copied.
 */
export async function copyPreviousDay(user, workDate) {
  // Problems with the target date apply to every entry, so report them once.
  const dateError = getDateError(workDate);
  if (dateError) throw dateError;
  await assertDayEditable(user._id, workDate);

  const from = await findPreviousWorkingDay(workDate);
  const hasEntries =
    from && (await TimesheetEntry.exists({ employeeId: user._id, workDate: from }));
  if (!hasEntries) {
    throw new ApiError(404, 'NOT_FOUND', `There are no entries on ${from} to copy`);
  }

  let copied = 0;
  const skipped = [];
  for (const entry of await getEntries(user._id, from)) {
    const { projectId, taskId, minutes, note } = entry;
    try {
      await createEntry(user, {
        workDate,
        projectId: String(projectId),
        taskId: String(taskId),
        minutes,
        note,
      });
      copied += 1;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      skipped.push({
        project: entry.project.code,
        task: entry.task.name,
        code: error.code,
        message: error.message,
      });
    }
  }

  return { from, copied, skipped };
}
