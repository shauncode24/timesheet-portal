import { formatDate } from '../utils/dates.js';
import StatusBadge from './StatusBadge.jsx';
import { toHours } from '../utils/hours.js';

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
            className={`card flex w-full cursor-pointer flex-col items-center gap-1 p-3 text-left text-xs ${
              day.date === selected ? 'border-2 border-accent' : ''
            } ${day.dayType === 'working' ? '' : 'bg-surface-muted text-ink-muted'}`}
          >
            <span>{formatDate(day.date, { weekday: 'short' })}</span>
            <span className="font-semibold">{formatDate(day.date, { day: 'numeric' })}</span>
            <span>{toHours(day.totalMinutes)}h</span>
            <StatusBadge status={day.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
