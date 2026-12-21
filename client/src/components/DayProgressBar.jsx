import { MAX_DAY_MINUTES, MIN_DAY_MINUTES, toHours } from '../utils/hours.js';

const SCALE_MINUTES = 12 * 60;
const percent = (minutes) => `${(Math.min(minutes, SCALE_MINUTES) / SCALE_MINUTES) * 100}%`;

function toneFor(minutes) {
  if (minutes > MAX_DAY_MINUTES) return 'bg-danger';
  return minutes >= MIN_DAY_MINUTES ? 'bg-success' : 'bg-warning';
}

// 0 to 12 hours, with the 8 to 10 hour band marked.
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
        <div className={`h-full ${toneFor(minutes)}`} style={{ width: percent(minutes) }} />
        <div
          className="absolute inset-y-0 border-x-2 border-ink-muted"
          style={{
            left: percent(MIN_DAY_MINUTES),
            width: percent(MAX_DAY_MINUTES - MIN_DAY_MINUTES),
          }}
        />
      </div>
      <p className="mt-1 text-xs text-ink-muted">Marked band: 8 to 10 hours</p>
    </div>
  );
}
