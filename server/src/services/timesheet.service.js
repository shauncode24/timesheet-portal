import { DayTimesheet } from '../models/DayTimesheet.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { addDays, getDateRange } from '../utils/dateUtils.js';
import { MAX_DAY_MINUTES, MIN_DAY_MINUTES } from '../utils/minutes.js';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { recordAudit } from './audit.service.js';
import {
  adjustDayTotal,
  assertDayEditable,
  dayLockedError,
  ensureDay,
  releaseMinutes,
} from './dayCounter.service.js';
import { invalidTransition, transitionDay } from './dayStatus.service.js';
import { assertCanLog, assertInProjectWindow, getDateError } from './entryRules.js';
import { getDayTypeLookup } from './holiday.service.js';

const DUPLICATE_KEY = 11000;
const UPDATE_ATTEMPTS = 20;

const snapshot = (entry) => ({
  workDate: entry.workDate,
  projectId: entry.projectId,
  taskId: entry.taskId,
  minutes: entry.minutes,
  note: entry.note ?? null,
});

const audit = (action, entry, extra) =>
  recordAudit({
    actorId: entry.employeeId,
    action,
    entityType: 'TimesheetEntry',
    entityId: entry._id,
    subjectEmployeeId: entry.employeeId,
    ...extra,
  });

export async function getEntries(employeeId, workDate) {
  const entries = await TimesheetEntry.find({ employeeId, workDate })
    .sort({ createdAt: 1, _id: 1 })
    .populate('projectId', 'code name')
    .populate('taskId', 'name')
    .lean();

  return entries.map(({ projectId: project, taskId: task, ...entry }) => ({
    ...entry,
    projectId: project._id,
    taskId: task._id,
    project: { code: project.code, name: project.name },
    task: { name: task.name },
  }));
}

// A day with no record yet is an empty draft.
export async function getDay(employeeId, workDate) {
  const [day, entries, dayTypeOf] = await Promise.all([
    DayTimesheet.findOne({ employeeId, workDate }).populate('reviewedBy', 'name'),
    getEntries(employeeId, workDate),
    getDayTypeLookup([workDate]),
  ]);
  const dateError = getDateError(workDate);

  return {
    workDate,
    dayType: dayTypeOf(workDate),
    status: day?.status ?? DAY_STATUS.DRAFT,
    totalMinutes: day?.totalMinutes ?? 0,
    submittedAt: day?.submittedAt,
    reviewedBy: day?.reviewedBy?.name,
    reviewedAt: day?.reviewedAt,
    reviewComment: day?.reviewComment,
    // Why new entries cannot be added for this date, or null.
    dateError: dateError && { code: dateError.code, message: dateError.message },
    entries,
  };
}

export async function getWeek(employeeId, start) {
  const dates = getDateRange(start, addDays(start, 6));
  const [days, dayTypeOf] = await Promise.all([
    DayTimesheet.find({ employeeId, workDate: { $in: dates } }).lean(),
    getDayTypeLookup(dates),
  ]);
  const byDate = new Map(days.map((day) => [day.workDate, day]));

  return dates.map((date) => ({
    date,
    dayType: dayTypeOf(date),
    status: byDate.get(date)?.status ?? DAY_STATUS.DRAFT,
    totalMinutes: byDate.get(date)?.totalMinutes ?? 0,
  }));
}

// Spec 7.1: check the rules, reserve the minutes, insert, and give them back if that fails.
export async function createEntry(user, details) {
  const { workDate, projectId, taskId, minutes } = details;
  const employeeId = user._id;

  const dateError = getDateError(workDate);
  if (dateError) throw dateError;
  const project = await assertCanLog(employeeId, projectId, taskId);
  assertInProjectWindow(project, workDate);

  await ensureDay(employeeId, workDate);
  await adjustDayTotal(employeeId, workDate, minutes);

  let entry;
  try {
    entry = await TimesheetEntry.create({ ...details, employeeId });
  } catch (error) {
    await releaseMinutes(employeeId, workDate, minutes);
    if (error.code !== DUPLICATE_KEY) throw error;
    throw new ApiError(
      409,
      'DUPLICATE_ENTRY',
      'This task already has an entry on this date. Edit that entry instead.',
    );
  }

  await audit('entry.created', entry, { after: snapshot(entry) });
  return entry.toJSON();
}

// Another person's entry is reported as missing, so ids cannot be probed.
async function findOwnEntry(employeeId, id) {
  const entry = await TimesheetEntry.findOne({ _id: id, employeeId });
  if (!entry) throw new ApiError(404, 'NOT_FOUND', 'Entry not found');
  return entry;
}

// Writes only if the minutes are still those the delta was computed from.
const saveIfUnchanged = (entry, changes) =>
  TimesheetEntry.findOneAndUpdate({ _id: entry._id, minutes: entry.minutes }, changes, {
    returnDocument: 'after',
    runValidators: true,
  });

/*
 * Spec 7.2. The order keeps the cap safe at every moment: more minutes are reserved before
 * the entry grows, and freed only after the entry has shrunk.
 */
async function applyChange(entry, changes) {
  const { employeeId, workDate } = entry;
  const delta = (changes.minutes ?? entry.minutes) - entry.minutes;

  if (delta > 0) {
    // Logging more time must still be allowed for this project and task (BR-08).
    await assertCanLog(employeeId, entry.projectId, entry.taskId);
    await adjustDayTotal(employeeId, workDate, delta);
    const updated = await saveIfUnchanged(entry, changes).catch(async (error) => {
      await releaseMinutes(employeeId, workDate, delta);
      throw error;
    });
    if (!updated) await releaseMinutes(employeeId, workDate, delta);
    return updated;
  }

  await assertDayEditable(employeeId, workDate);
  const updated = await saveIfUnchanged(entry, changes);
  if (updated && delta < 0) {
    try {
      await adjustDayTotal(employeeId, workDate, delta);
    } catch (error) {
      // The day was submitted in between: put the entry back.
      await TimesheetEntry.updateOne({ _id: entry._id }, snapshot(entry));
      throw error;
    }
  }
  return updated;
}

export async function updateEntry(user, id, changes) {
  for (let attempt = 0; attempt < UPDATE_ATTEMPTS; attempt += 1) {
    const entry = await findOwnEntry(user._id, id);
    const updated = await applyChange(entry, changes);
    if (updated) {
      await audit('entry.updated', updated, { before: snapshot(entry), after: snapshot(updated) });
      return updated.toJSON();
    }
  }
  throw new Error(`Entry ${id} kept changing while being updated`);
}

// Spec 7.3. Only one of two simultaneous deletes gets the document, so minutes return once.
export async function deleteEntry(user, id) {
  const { workDate } = await findOwnEntry(user._id, id);
  await assertDayEditable(user._id, workDate);

  const entry = await TimesheetEntry.findOneAndDelete({ _id: id, employeeId: user._id });
  if (!entry) throw new ApiError(404, 'NOT_FOUND', 'Entry not found');

  try {
    await adjustDayTotal(user._id, workDate, -entry.minutes);
  } catch (error) {
    await TimesheetEntry.create(entry.toObject());
    throw error;
  }

  await audit('entry.deleted', entry, { before: snapshot(entry) });
  return entry.toJSON();
}

// BR-04, spec 7.4: the status and the total are checked by the same update that submits.
export async function submitDay(user, workDate) {
  const employeeId = user._id;
  const dayType = (await getDayTypeLookup([workDate]))(workDate);
  const minimum = dayType === 'working' ? MIN_DAY_MINUTES : 1;

  const day = await transitionDay('submit', {
    actorId: employeeId,
    employeeId,
    workDate,
    filter: { totalMinutes: { $gte: minimum, $lte: MAX_DAY_MINUTES } },
    // A resubmitted day starts a fresh review.
    set: { submittedAt: new Date(), reviewedBy: null, reviewedAt: null, reviewComment: null },
  });
  if (day) return day.toJSON();

  const current = await DayTimesheet.findOne({ employeeId, workDate });
  if (current?.status === DAY_STATUS.APPROVED) throw dayLockedError();
  if (current?.status === DAY_STATUS.SUBMITTED) {
    throw invalidTransition('This day is already submitted');
  }
  throw new ApiError(
    422,
    'MIN_HOURS_NOT_MET',
    dayType === 'working'
      ? 'At least 8 hours are needed to submit a working day'
      : 'Add at least one entry before submitting',
  );
}

export async function recallDay(user, workDate) {
  const day = await transitionDay('recall', {
    actorId: user._id,
    employeeId: user._id,
    workDate,
    set: { submittedAt: null },
  });
  if (!day) throw invalidTransition('Only a submitted day that is not yet reviewed can be recalled');
  return day.toJSON();
}
