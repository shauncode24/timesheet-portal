import { MAX_DAY_MINUTES, MIN_DAY_MINUTES, toHours } from '../utils/hours.js';

const SCALE_MINUTES = 12 * 60;
const percent = (minutes) => `${(Math.min(minutes, SCALE_MINUTES) / SCALE_MINUTES) * 100}%`;

function toneFor(minutes) {
  if (minutes > MAX_DAY_MINUTES) return 'bg-danger';
  return minutes >= MIN_DAY_MINUTES ? 'bg-success' : 'bg-warning';
}

const MARKS = [
  { minutes: 0, label: '0 h', className: '' },
  { minutes: MIN_DAY_MINUTES, label: '8 h min', className: '-translate-x-1/2' },
  { minutes: MAX_DAY_MINUTES, label: '10 h max', className: '-translate-x-1/2' },
  { minutes: SCALE_MINUTES, label: '12 h', className: '-translate-x-full' },
];

// 0 to 12 hours, with the 8 to 10 hour band shaded.
export default function DayProgressBar({ minutes }) {
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Hours logged"
        aria-valuemin={0}
        aria-valuemax={12}
        aria-valuenow={toHours(minutes)}
        className="relative h-3 overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className="absolute inset-y-0 bg-success-soft"
          style={{
            left: percent(MIN_DAY_MINUTES),
            width: percent(MAX_DAY_MINUTES - MIN_DAY_MINUTES),
          }}
        />
        <div
          className={`absolute inset-y-0 left-0 rounded-full ${toneFor(minutes)}`}
          style={{ width: percent(minutes) }}
        />
      </div>
      <div className="relative mt-2 h-4 text-xs text-ink-muted" aria-hidden="true">
        {MARKS.map((mark) => (
          <span
            key={mark.label}
            className={`absolute whitespace-nowrap ${mark.className}`}
            style={{ left: percent(mark.minutes) }}
          >
            {mark.label}
          </span>
        ))}
      </div>
    </div>
  );
}
