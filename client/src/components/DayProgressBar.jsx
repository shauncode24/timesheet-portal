import { MIN_DAY_MINUTES, USUAL_MAX_DAY_MINUTES, toHours } from '../utils/hours.js';

const BASE_SCALE = 12 * 60;

// 12 hours, or the next even hour above the total when the day runs longer.
const scaleFor = (minutes) => Math.max(BASE_SCALE, Math.ceil(minutes / 120) * 120);

function toneFor(minutes) {
  if (minutes > USUAL_MAX_DAY_MINUTES) return 'bg-danger';
  return minutes >= MIN_DAY_MINUTES ? 'bg-success' : 'bg-warning';
}

// The 8 to 10 hour band is shaded: the usual day, not a limit.
export default function DayProgressBar({ minutes }) {
  const scale = scaleFor(minutes);
  const percent = (value) => `${(Math.min(value, scale) / scale) * 100}%`;
  const marks = [
    { minutes: 0, label: '0 h', className: '' },
    { minutes: MIN_DAY_MINUTES, label: '8 h', className: '-translate-x-1/2' },
    { minutes: USUAL_MAX_DAY_MINUTES, label: '10 h', className: '-translate-x-1/2' },
    { minutes: scale, label: `${scale / 60} h`, className: '-translate-x-full' },
  ];

  return (
    <div>
      <div
        role="progressbar"
        aria-label="Hours logged"
        aria-valuemin={0}
        aria-valuemax={scale / 60}
        aria-valuenow={toHours(minutes)}
        className="relative h-3 overflow-hidden rounded-full bg-surface-muted"
      >
        <div
          className="absolute inset-y-0 bg-success-soft"
          style={{
            left: percent(MIN_DAY_MINUTES),
            width: percent(USUAL_MAX_DAY_MINUTES - MIN_DAY_MINUTES),
          }}
        />
        <div
          className={`absolute inset-y-0 left-0 rounded-full ${toneFor(minutes)}`}
          style={{ width: percent(minutes) }}
        />
      </div>
      <div className="relative mt-2 h-4 text-xs text-ink-muted" aria-hidden="true">
        {marks.map((mark) => (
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
