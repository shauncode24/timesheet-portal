import { formatDate } from '../utils/dates.js';
import { toHours } from '../utils/hours.js';
import StatusBadge from './StatusBadge.jsx';

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default function WeekStrip({ days, selected, onSelect }) {
  return (
    <ul className="grid grid-cols-7 gap-2 sm:gap-3">
      {days.map((day) => {
        const empty = day.totalMinutes === 0 && day.dayType !== 'working';
        return (
          <li key={day.date}>
            <button
              type="button"
              onClick={() => onSelect(day.date)}
              aria-current={day.date === selected ? 'date' : undefined}
              aria-label={`${formatDate(day.date)}, ${toHours(day.totalMinutes)} hours, ${day.status}, ${day.dayType} day`}
              className={`card flex w-full cursor-pointer flex-col items-start gap-1 text-left ${
                day.date === selected ? 'border-2 border-accent p-[calc(0.75rem-1px)]' : 'p-3'
              }`}
            >
              <span className="text-xs text-ink-muted">
                {formatDate(day.date, { weekday: 'short' })} {formatDate(day.date, { day: 'numeric' })}
              </span>
              <span className="text-lg leading-tight font-semibold tabular-nums">
                {day.totalMinutes ? toHours(day.totalMinutes).toFixed(2) : '—'}
              </span>
              {empty ? (
                <span className="text-xs text-ink-muted">{capitalise(day.dayType)}</span>
              ) : (
                <StatusBadge status={day.status} />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
