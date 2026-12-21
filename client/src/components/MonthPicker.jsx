const label = (month) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

const shift = (month, by) => {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
};

// Previous / next month around the month's name.
export default function MonthPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" className="btn" aria-label="Previous month" onClick={() => onChange(shift(value, -1))}>
        ‹
      </button>
      <span className="min-w-32 text-center text-sm font-semibold" aria-live="polite">
        {label(value)}
      </span>
      <button type="button" className="btn" aria-label="Next month" onClick={() => onChange(shift(value, 1))}>
        ›
      </button>
    </div>
  );
}
