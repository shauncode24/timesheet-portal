import { QUICK_RANGES, rangeError } from '../utils/ranges.js';
import FormField from './FormField.jsx';

// The quick range buttons. "Custom" is lit when the dates match none of them.
export function QuickRanges({ value, onChange, onCustom }) {
  const matches = QUICK_RANGES.map((range) => {
    const { from, to } = range.get();
    return { range, from, to, active: from === value.from && to === value.to };
  });
  const custom = !matches.some((match) => match.active);

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quick ranges">
      {matches.map(({ range, from, to, active }) => (
        <button
          key={range.key}
          type="button"
          aria-pressed={active}
          className={`btn ${active ? 'btn-primary' : ''}`}
          onClick={() => onChange({ from, to })}
        >
          {range.label}
        </button>
      ))}
      <button
        type="button"
        aria-pressed={custom}
        className={`btn ${custom ? 'btn-primary' : ''}`}
        onClick={onCustom}
      >
        Custom
      </button>
    </div>
  );
}

// The From and To inputs, to sit in a filter row.
export function RangeFields({ value, onChange, fromRef }) {
  const error = rangeError(value);

  return (
    <>
      <FormField label="From" className="w-40">
        <input
          ref={fromRef}
          type="date"
          className="input"
          value={value.from}
          onChange={(event) => onChange({ ...value, from: event.target.value })}
        />
      </FormField>
      <FormField label="To" error={error ?? undefined} className="w-40">
        <input
          type="date"
          className="input"
          value={value.to}
          onChange={(event) => onChange({ ...value, to: event.target.value })}
        />
      </FormField>
    </>
  );
}
