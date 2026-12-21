import { addDays, formatDate } from '../../utils/dates.js';

const SCALE_HOURS = 10;
const COMPACT_ABOVE = 14;

// The API lists only days with time; the chart needs the gaps too.
function fillDays(byDay, from, to) {
  const hours = new Map(byDay.map((day) => [day.date, day.hours]));
  const days = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.push({ date, hours: hours.get(date) ?? 0 });
  }
  return days;
}

const toneFor = (hours) => {
  if (hours > SCALE_HOURS) return 'bg-danger';
  return hours < 8 ? 'bg-warning' : 'bg-accent';
};

// One bar per day. Up to two weeks each bar names its weekday and hours; longer ranges
// show the day number only, and the hours are in the bar's tooltip.
export default function DailyBars({ byDay, from, to }) {
  const days = fillDays(byDay, from, to);
  const compact = days.length > COMPACT_ABOVE;
  const scale = Math.max(SCALE_HOURS, ...days.map((day) => day.hours));
  // Long ranges label every few days so the numbers do not run together.
  const step = compact ? Math.ceil(days.length / 12) : 1;

  return (
    <div
      role="img"
      aria-label={`Hours per day: ${days.map((day) => `${formatDate(day.date)} ${day.hours}`).join(', ')}`}
      className={`flex items-stretch ${compact ? 'gap-1' : 'gap-3'}`}
    >
      {days.map((day, index) => (
        <div
          key={day.date}
          title={`${formatDate(day.date)}: ${day.hours} h`}
          className="flex min-w-0 flex-1 flex-col items-center"
        >
          <div className="flex h-36 w-full items-end justify-center">
            {day.hours > 0 && (
              <span
                className={`block w-full max-w-10 rounded-t-md ${toneFor(day.hours)}`}
                style={{ height: `${(day.hours / scale) * 100}%` }}
              />
            )}
          </div>
          <span className="mt-2 h-4 text-xs whitespace-nowrap">
            {compact
              ? index % step === 0 && formatDate(day.date, { day: 'numeric' })
              : formatDate(day.date, { weekday: 'narrow' })}
          </span>
          {!compact && <span className="text-xs font-semibold">{day.hours || '–'}</span>}
        </div>
      ))}
    </div>
  );
}
