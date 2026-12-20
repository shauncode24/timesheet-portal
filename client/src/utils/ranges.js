import { addDays, today, weekStart } from './dates.js';

const MAX_RANGE_DAYS = 366;

const monthStart = (date) => `${date.slice(0, 7)}-01`;

function thisWeek(now) {
  const from = weekStart(now);
  return { from, to: addDays(from, 6) };
}

function thisMonth(now) {
  const from = monthStart(now);
  // 31 days after the 1st is always inside the next month.
  return { from, to: addDays(monthStart(addDays(from, 31)), -1) };
}

export const QUICK_RANGES = [
  { key: 'thisWeek', label: 'This week', get: () => thisWeek(today()) },
  { key: 'lastWeek', label: 'Last week', get: () => thisWeek(addDays(weekStart(today()), -7)) },
  { key: 'thisMonth', label: 'This month', get: () => thisMonth(today()) },
  {
    key: 'lastMonth',
    label: 'Last month',
    get: () => thisMonth(addDays(monthStart(today()), -1)),
  },
];

// BR-20, as the server checks it. Returns null for a usable range.
export function rangeError({ from, to }) {
  if (!from || !to) return 'Choose both dates';
  if (from > to) return 'The end date is before the start date';
  if (to > addDays(from, MAX_RANGE_DAYS - 1)) return 'A range cannot be longer than 366 days';
  return null;
}
