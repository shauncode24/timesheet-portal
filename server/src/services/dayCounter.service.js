// The DayTimesheet document is the atomic counter behind the daily cap (spec section 7).
// Every change to totalMinutes goes through this file.
import { DayTimesheet } from '../models/DayTimesheet.js';
import { ApiError } from '../utils/ApiError.js';
import { MAX_DAY_MINUTES } from '../utils/minutes.js';
import { EDITABLE_STATUSES } from '../utils/stateMachine.js';

const DUPLICATE_KEY = 11000;

export const dayLockedError = () =>
  new ApiError(409, 'DAY_LOCKED', 'This day is submitted or approved and cannot be changed');

export async function ensureDay(employeeId, workDate) {
  try {
    await DayTimesheet.updateOne(
      { employeeId, workDate },
      { $setOnInsert: { employeeId, workDate } },
      { upsert: true },
    );
  } catch (error) {
    // Two first entries at once can both try to insert; the other one created the day.
    if (error.code !== DUPLICATE_KEY) throw error;
  }
}

/*
 * Adds `delta` minutes (negative to remove) in one conditional update, so the check and the
 * change cannot be separated by another request. Throws if the day is locked or too full.
 */
export async function adjustDayTotal(employeeId, workDate, delta) {
  const updated = await DayTimesheet.findOneAndUpdate(
    {
      employeeId,
      workDate,
      status: { $in: EDITABLE_STATUSES },
      ...(delta > 0 && { totalMinutes: { $lte: MAX_DAY_MINUTES - delta } }),
    },
    { $inc: { totalMinutes: delta } },
    { returnDocument: 'after' },
  );
  if (updated) return;

  const day = await DayTimesheet.findOne({ employeeId, workDate });
  if (!day || !EDITABLE_STATUSES.includes(day.status)) throw dayLockedError();
  throw new ApiError(409, 'DAILY_CAP_EXCEEDED', 'A day cannot have more than 24 hours');
}

// Undoes a reservation whose entry was not saved. Unconditional: the minutes must come back.
export async function releaseMinutes(employeeId, workDate, minutes) {
  await DayTimesheet.updateOne({ employeeId, workDate }, { $inc: { totalMinutes: -minutes } });
}

export async function assertDayEditable(employeeId, workDate) {
  const day = await DayTimesheet.findOne({ employeeId, workDate });
  if (day && !EDITABLE_STATUSES.includes(day.status)) throw dayLockedError();
}
