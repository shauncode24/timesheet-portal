import { formatDate } from '../utils/dates.js';
import { toHours } from '../utils/hours.js';

const STATUS_DOT = {
  draft: 'bg-line',
  submitted: 'bg-warning',
  approved: 'bg-success',
  rejected: 'bg-danger',
};

export default function WeekStrip({ days, selected, onSelect }) {
  return (
    <ul className="grid grid-cols-7 gap-1">
      {days.map((day) => (
        <li key={day.date}>
          <button
            type="button"
            onClick={() => onSelect(day.date)}
            aria-current={day.date === selected ? 'date' : undefined}
            aria-label={`${formatDate(day.date)}, ${toHours(day.totalMinutes)} hours, ${day.status}, ${day.dayType} day`}
            className={`flex w-full cursor-pointer flex-col items-center gap-1 rounded-md border px-0.5 py-2 text-xs ${
              day.date === selected ? 'border-accent' : 'border-line'
            } ${day.dayType === 'working' ? 'bg-surface' : 'bg-surface-muted text-ink-muted'}`}
          >
            <span>{formatDate(day.date, { weekday: 'short' })}</span>
            <span className="font-semibold">{formatDate(day.date, { day: 'numeric' })}</span>
            <span>{toHours(day.totalMinutes)}h</span>
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[day.status]}`} />
          </button>
        </li>
      ))}
    </ul>
  );
}
