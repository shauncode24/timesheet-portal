import { DayTimesheet } from '../models/DayTimesheet.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/pagination.js';
import { invalidTransition, transitionDay } from './dayStatus.service.js';
import { getDay } from './timesheet.service.js';

const forbidden = (message) => new ApiError(403, 'FORBIDDEN', message);

// BR-13: the direct manager or an admin, and never for one's own day.
async function assertCanReview(actor, employeeId) {
  if (String(actor._id) === employeeId) throw forbidden('You cannot review your own day');
  if (actor.role === 'admin') return;
  if (!(await User.exists({ _id: employeeId, managerId: actor._id }))) {
    throw forbidden('Only the direct manager or an admin can review this day');
  }
}

// Your own days are never listed, since you cannot review them.
export async function employeeFilter(actor, employeeId) {
  if (employeeId) {
    await assertCanReview(actor, employeeId);
    return employeeId;
  }
  if (actor.role === 'admin') return { $ne: actor._id };
  const reports = await User.find({ managerId: actor._id, _id: { $ne: actor._id } }).distinct('_id');
  return { $in: reports };
}

export async function listDays(actor, { status, employeeId, from, to, page, limit }) {
  const filter = {
    status,
    employeeId: await employeeFilter(actor, employeeId),
    ...((from || to) && { workDate: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
  };
  const { items, meta } = await paginate(
    DayTimesheet,
    filter,
    { page, limit },
    { workDate: 1, _id: 1 },
  );
  await DayTimesheet.populate(items, { path: 'employeeId', select: 'name employeeCode' });

  return {
    meta,
    items: items.map((day) => ({
      _id: day._id,
      employee: {
        _id: day.employeeId._id,
        name: day.employeeId.name,
        employeeCode: day.employeeId.employeeCode,
      },
      workDate: day.workDate,
      totalMinutes: day.totalMinutes,
      status: day.status,
      submittedAt: day.submittedAt,
    })),
  };
}

export async function getReviewDay(actor, employeeId, date) {
  await assertCanReview(actor, employeeId);
  return getDay(employeeId, date);
}

async function review(action, actor, { employeeId, workDate }, comment) {
  const day = await transitionDay(action, {
    actorId: actor._id,
    employeeId,
    workDate,
    set: { reviewedBy: actor._id, reviewedAt: new Date(), reviewComment: comment ?? null },
    reason: comment,
  });
  if (day) return day.toJSON();

  if (!(await DayTimesheet.exists({ employeeId, workDate }))) {
    throw new ApiError(404, 'NOT_FOUND', 'No timesheet for this employee and date');
  }
  throw invalidTransition('This day has already been changed. Refresh and check its status.');
}

export async function approveDay(actor, key) {
  await assertCanReview(actor, key.employeeId);
  return review('approve', actor, key);
}

/*
 * FR-W5. Each day follows the single-approve rules; one that fails is reported and does not
 * stop the others. One at a time, so a large batch does not flood the database.
 */
export async function bulkApprove(actor, items) {
  const results = [];
  for (const item of items) {
    try {
      await approveDay(actor, item);
      results.push({ ...item, approved: true });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      results.push({ ...item, approved: false, code: error.code, message: error.message });
    }
  }
  return { results };
}

export async function rejectDay(actor, { comment, ...key }) {
  await assertCanReview(actor, key.employeeId);
  return review('reject', actor, key, comment);
}

// Admin only, enforced by the route. The reason is shown to the employee.
export async function reopenDay(actor, { reason, ...key }) {
  return review('reopen', actor, key, reason);
}
