import { CELL_FLAGS } from '../utils/cellFlags.js';
import { formatDate } from '../utils/dates.js';
import { toHours } from '../utils/hours.js';

const LEGEND = [
  ['ok', '8–10 h'],
  ['under', 'Under 8 h'],
  ['missing', 'Missing'],
  ['pending', 'Pending'],
  ['rejected', 'Rejected'],
  ['weekend', 'Weekend / holiday'],
  ['future', 'Future'],
];

const stickyCell = 'sticky left-0 z-10 bg-surface px-2 py-1.5 text-left';
const nameClass = 'text-xs font-semibold tracking-[0.08em] text-heading uppercase';

function Cell({ cell }) {
  const flag = CELL_FLAGS[cell.flag];
  // Brackets: time that exists but the status filter leaves out of the totals.
  const hours = cell.minutes
    ? toHours(cell.minutes)
    : cell.loggedMinutes
      ? `(${toHours(cell.loggedMinutes)})`
      : cell.flag === 'missing'
        ? '–'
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
      className={`grid-cell min-w-6 rounded-md px-0.5 py-1.5 text-center text-[11px] ${flag ? `flag-${cell.flag}` : ''}`}
      title={description}
    >
      {hours}
      <span className="sr-only">{flag?.label}</span>
    </td>
  );
}

export function GridLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs" aria-label="Legend">
      {LEGEND.map(([key, label]) => (
        <li key={key} className="flex items-center gap-2">
          <span className={`flag-${key} grid-cell inline-block size-5 rounded-md`} />
          {label}
        </li>
      ))}
      <li className="text-ink-muted">(hours) logged, but not counted in the totals</li>
    </ul>
  );
}

export default function MonthlyGrid({ grid }) {
  return (
    <div className="relative max-h-[70vh] overflow-auto rounded-lg border border-line bg-surface p-2">
      <table className="w-max border-separate border-spacing-0.5 text-xs tabular-nums">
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
                title={formatDate(day.date)}
                className="sticky top-0 z-20 min-w-6 bg-surface px-0.5 py-2 text-center"
              >
                {formatDate(day.date, { day: 'numeric' })}
                <span className="sr-only"> {formatDate(day.date, { weekday: 'long' })}</span>
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-20 bg-surface px-3 py-2 text-right">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row) => (
            <tr key={row.employee._id}>
              <th scope="row" className={`${stickyCell} ${nameClass} max-w-32 truncate sm:max-w-48`}>
                {row.employee.name}
              </th>
              {row.cells.map((cell) => (
                <Cell key={cell.date} cell={cell} />
              ))}
              <td className="rounded-md px-3 py-1.5 text-right text-sm font-semibold">{row.hours}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <th scope="row" className={`${stickyCell} ${nameClass}`}>
              Day total
            </th>
            {grid.columnTotals.map((column) => (
              <td key={column.date} className="rounded-md px-0.5 py-1.5 text-center text-[11px]">
                {column.hours || ''}
              </td>
            ))}
            <td className="rounded-md px-3 py-1.5 text-right text-sm">{grid.totals.hours}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
