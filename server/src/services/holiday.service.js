import { Holiday } from '../models/Holiday.js';
import { ApiError } from '../utils/ApiError.js';
import { getDayType } from '../utils/dateUtils.js';
import { recordAudit } from './audit.service.js';

const audit = (actor, action, holiday, extra) =>
  recordAudit({
    actorId: actor._id,
    action,
    entityType: 'Holiday',
    entityId: holiday._id,
    ...extra,
  });

const snapshot = ({ date, name }) => ({ date, name });

export async function createHoliday(actor, details) {
  const holiday = await Holiday.create(details);
  await audit(actor, 'holiday.created', holiday, { after: snapshot(holiday) });
  return holiday.toJSON();
}

export async function listHolidays(year) {
  return Holiday.find({ date: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } }).sort({ date: 1 });
}

export async function deleteHoliday(actor, id) {
  const holiday = await Holiday.findByIdAndDelete(id);
  if (!holiday) throw new ApiError(404, 'NOT_FOUND', 'Holiday not found');
  await audit(actor, 'holiday.deleted', holiday, { before: snapshot(holiday) });
  return holiday.toJSON();
}

// Returns a function giving the day type (working, weekend, holiday) of any of these dates.
export async function getDayTypeLookup(dates) {
  const holidays = await Holiday.find({ date: { $in: dates } }).lean();
  const holidayDates = new Set(holidays.map((holiday) => holiday.date));
  return (date) => getDayType(date, holidayDates);
}
