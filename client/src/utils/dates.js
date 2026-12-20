// Work dates are 'YYYY-MM-DD' strings in the organisation's timezone (D2).
export const ORG_TIMEZONE = 'Asia/Kolkata';

const toUtc = (date) => new Date(`${date}T00:00:00Z`);

export function today() {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ORG_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDays(date, days) {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

// The Monday of the week containing this date.
export const weekStart = (date) => addDays(date, -((toUtc(date).getUTCDay() + 6) % 7));

export const formatDate = (date, options = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toUtc(date));

export const isDateString = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') &&
  !Number.isNaN(toUtc(value).getTime()) &&
  addDays(value, 0) === value;
