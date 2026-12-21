// Work dates are 'YYYY-MM-DD' strings (D2). UTC is used only for calendar arithmetic,
// so the server's own timezone never changes a result.
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (date) => new Date(`${date}T00:00:00Z`);
const fromUtc = (value) => value.toISOString().slice(0, 10);

export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const parsed = toUtc(value);
  // Rejects impossible dates such as 2026-02-31, which Date would roll over.
  return !Number.isNaN(parsed.getTime()) && fromUtc(parsed) === value;
}

export function isValidMonth(value) {
  return typeof value === 'string' && MONTH_PATTERN.test(value);
}

export function todayIn(timeZone, now = new Date()) {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

// The hour of day (0-23) on the clock in the given timezone.
export function hourIn(timeZone, now = new Date()) {
  const hour = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', hour: '2-digit' })
    .formatToParts(now)
    .find((part) => part.type === 'hour').value;
  return Number(hour);
}

// The instant at which this date begins in the given timezone, for filtering timestamps.
export function startOfDay(date, timeZone) {
  const guess = toUtc(date);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(guess);
  const at = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
  // How far that zone's clock is ahead of UTC.
  const offset =
    Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute, at.second) - guess.getTime();
  return new Date(guess.getTime() - offset);
}

export function addDays(date, days) {
  return fromUtc(new Date(toUtc(date).getTime() + days * DAY_MS));
}

// The Monday of the week containing this date.
export const weekStart = (date) => addDays(date, -((toUtc(date).getUTCDay() + 6) % 7));

export function getDateRange(from, to) {
  const dates = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function getMonthDates(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0));
  return getDateRange(`${month}-01`, fromUtc(lastDay));
}

export function isWeekend(date) {
  const weekday = toUtc(date).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function getDayType(date, holidayDates = new Set()) {
  if (holidayDates.has(date)) return 'holiday';
  return isWeekend(date) ? 'weekend' : 'working';
}

export function isFutureDate(date, today) {
  return date > today;
}

export function isTooOld(date, today, limitDays) {
  return date < addDays(today, -limitDays);
}
