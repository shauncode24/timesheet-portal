// Every status change is one update conditional on the current status (BR-11, spec 7.5).
import { DayTimesheet } from '../models/DayTimesheet.js';
import { ApiError } from '../utils/ApiError.js';
import { DAY_ACTIONS } from '../utils/stateMachine.js';
import { recordAudit } from './audit.service.js';

const ACTION_AUDIT = {
  submit: 'day.submitted',
  recall: 'day.recalled',
  approve: 'day.approved',
  reject: 'day.rejected',
  reopen: 'day.reopened',
};

export const invalidTransition = (message = 'The day is not in a status that allows this') =>
  new ApiError(409, 'INVALID_TRANSITION', message);

/*
 * Applies the action only if the day still has an allowed status and matches `filter`, so two
 * requests cannot both act on it. Returns the new day, or null if nothing matched.
 */
export async function transitionDay(action, { actorId, employeeId, workDate, filter, set, reason }) {
  const { from, to } = DAY_ACTIONS[action];
  const before = await DayTimesheet.findOneAndUpdate(
    { employeeId, workDate, status: { $in: from }, ...filter },
    { $set: { ...set, status: to } },
    { returnDocument: 'before' },
  );
  if (!before) return null;

  await recordAudit({
    actorId,
    action: ACTION_AUDIT[action],
    entityType: 'DayTimesheet',
    entityId: before._id,
    subjectEmployeeId: employeeId,
    before: { status: before.status },
    after: { status: to, totalMinutes: before.totalMinutes },
    reason,
  });
  return DayTimesheet.findById(before._id);
}
