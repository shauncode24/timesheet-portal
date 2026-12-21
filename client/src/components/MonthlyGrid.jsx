import { CELL_FLAGS } from '../utils/cellFlags.js';
import { formatDate } from '../utils/dates.js';
import { toHours } from '../utils/hours.js';

const stickyCell = 'sticky left-0 z-10 border border-line bg-surface px-2 py-1 text-left';

function Cell({ cell }) {
  const flag = CELL_FLAGS[cell.flag];
  // Brackets: time that exists but the status filter leaves out of the totals.
  const hours = cell.minutes
    ? toHours(cell.minutes)
    : cell.loggedMinutes
      ? `(${toHours(cell.loggedMinutes)})`
      : '';
  const description = [
    formatDate(cell.date),
    flag?.label,
    cell.loggedMinutes && `${toHours(cell.loggedMinutes)} hours logged`,
    cell.status,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <td
      className={`rounded-md border border-line px-1 py-1 text-center ${flag ? `flag-${cell.flag}` : ''}`}
      title={description}
    >
      <span className="block min-h-4">{hours}</span>
      <span className="block text-[10px] text-ink-muted" aria-hidden="true">
        {flag?.mark}
      </span>
      <span className="sr-only">{flag?.label}</span>
    </td>
  );
}

export function GridLegend() {
  return (
    <ul className="flex flex-wrap gap-3 text-xs" aria-label="Legend">
      {Object.entries(CELL_FLAGS).map(([key, flag]) => (
        <li key={key} className="flex items-center gap-1">
          <span className={`flag-${key} inline-block w-5 border border-line text-center`}>
            {flag.mark}
          </span>
          {flag.label}
        </li>
      ))}
      <li className="text-ink-muted">(hours) logged, but not counted in the totals</li>
    </ul>
  );
}

export default function MonthlyGrid({ grid }) {
  return (
    <div className="relative max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface">
      <table className="w-max border-collapse text-xs tabular-nums">
        <caption className="sr-only">Hours per employee per day</caption>
        <thead>
          <tr>
            <th scope="col" className={`${stickyCell} top-0 z-30`}>
              Employee
            </th>
            {grid.days.map((day) => (
              <th
                key={day.date}
                scope="col"
                className="sticky top-0 z-20 min-w-9 border border-line bg-surface px-1 py-1"
              >
                <span className="block">{formatDate(day.date, { day: 'numeric' })}</span>
                <span className="block font-normal text-ink-muted">
                  {formatDate(day.date, { weekday: 'narrow' })}
                </span>
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-20 border border-line bg-surface px-2 py-1">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row) => (
            <tr key={row.employee._id}>
              <th scope="row" className={`${stickyCell} max-w-32 truncate font-medium sm:max-w-48`}>
                {row.employee.name}
              </th>
              {row.cells.map((cell) => (
                <Cell key={cell.date} cell={cell} />
              ))}
              <td className="rounded-md border border-line px-2 text-right font-semibold">{row.hours}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <th scope="row" className={stickyCell}>
              Total
            </th>
            {grid.columnTotals.map((column) => (
              <td key={column.date} className="rounded-md border border-line px-1 py-1 text-center">
                {column.hours || ''}
              </td>
            ))}
            <td className="rounded-md border border-line px-2 text-right">{grid.totals.hours}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
