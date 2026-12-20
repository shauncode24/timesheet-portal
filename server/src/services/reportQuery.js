// Pieces shared by the reports (spec section 8). All sums are in minutes.
import { TimesheetEntry } from '../models/TimesheetEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { addDays } from '../utils/dateUtils.js';
import { minutesToHours } from '../utils/minutes.js';
import { DAY_STATUS } from '../utils/stateMachine.js';

const MAX_RANGE_DAYS = 366;

export const ALL_STATUSES = Object.values(DAY_STATUS);
// D8
export const MANAGER_STATUSES = [DAY_STATUS.SUBMITTED, DAY_STATUS.APPROVED];

// BR-20
export function assertValidRange(from, to) {
  const fail = (message) => {
    throw new ApiError(400, 'VALIDATION_ERROR', message, [{ field: 'to', message }]);
  };
  if (from > to) fail('The end date is before the start date');
  if (to > addDays(from, MAX_RANGE_DAYS - 1)) fail('A range cannot be longer than 366 days');
}

// Pipeline stages giving the matching entries on days with one of these statuses.
export function entryStages(match, statuses = ALL_STATUSES) {
  if (statuses.length === ALL_STATUSES.length) return [{ $match: match }];
  return [
    { $match: match },
    {
      $lookup: {
        from: 'daytimesheets',
        localField: 'employeeId',
        foreignField: 'employeeId',
        let: { workDate: '$workDate' },
        pipeline: [
          { $match: { $expr: { $eq: ['$workDate', '$$workDate'] } } },
          { $project: { status: 1 } },
        ],
        as: 'day',
      },
    },
    { $match: { 'day.status': { $in: statuses } } },
  ];
}

export const aggregateEntries = (match, statuses, stages) =>
  TimesheetEntry.aggregate([...entryStages(match, statuses), ...stages]);

export const withHours = (minutes) => ({ minutes, hours: minutesToHours(minutes) });

export const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);

// Map.groupBy needs Node 21; the project supports 20.
export function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

export async function lookupById(model, ids, fields) {
  const documents = await model.find({ _id: { $in: ids } }, fields).lean();
  const byId = new Map(documents.map((document) => [String(document._id), document]));
  return (id) => byId.get(String(id));
}
