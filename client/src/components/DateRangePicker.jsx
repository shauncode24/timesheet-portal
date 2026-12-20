import { QUICK_RANGES, rangeError } from '../utils/ranges.js';
import FormField from './FormField.jsx';

export default function DateRangePicker({ value, onChange }) {
  const error = rangeError(value);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick ranges">
        {QUICK_RANGES.map((range) => {
          const { from, to } = range.get();
          const active = from === value.from && to === value.to;
          return (
            <button
              key={range.key}
              type="button"
              aria-pressed={active}
              className={`btn ${active ? 'btn-primary' : ''}`}
              onClick={() => onChange({ from, to })}
            >
              {range.label}
            </button>
          );
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="From">
          <input
            type="date"
            className="input"
            value={value.from}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
          />
        </FormField>
        <FormField label="To" error={error ?? undefined}>
          <input
            type="date"
            className="input"
            value={value.to}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
          />
        </FormField>
      </div>
    </div>
  );
}
