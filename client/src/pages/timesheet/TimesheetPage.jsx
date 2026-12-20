import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { fetchDay, fetchWeek } from '../../api/timesheets.js';
import { ErrorState, Loading } from '../../components/PageState.jsx';
import WeekStrip from '../../components/WeekStrip.jsx';
import { addDays, isDateString, today, weekStart } from '../../utils/dates.js';
import DayEditor from './DayEditor.jsx';

export default function TimesheetPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const date = isDateString(requested) ? requested : today();
  const start = weekStart(date);

  const week = useQuery({ queryKey: ['timesheet', 'week', start], queryFn: () => fetchWeek(start) });
  const day = useQuery({ queryKey: ['timesheet', 'day', date], queryFn: () => fetchDay(date) });

  const select = (value) => {
    if (isDateString(value)) setParams({ date: value });
  };

  return (
    <section className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">My timesheet</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn" onClick={() => select(addDays(date, -7))}>
            Previous week
          </button>
          <button type="button" className="btn" onClick={() => select(addDays(date, 7))}>
            Next week
          </button>
          <label className="flex items-center gap-2 text-sm">
            Date
            <input
              type="date"
              className="input"
              value={date}
              onChange={(event) => select(event.target.value)}
            />
          </label>
        </div>
      </div>

      {week.isPending && <Loading label="Loading week…" />}
      {week.error && <ErrorState error={week.error} onRetry={week.refetch} />}
      {week.data && <WeekStrip days={week.data} selected={date} onSelect={select} />}

      {day.isPending && <Loading />}
      {day.error && <ErrorState error={day.error} onRetry={day.refetch} />}
      {/* The key drops unsaved values when the date changes. */}
      {day.data && <DayEditor key={date} day={day.data} />}
    </section>
  );
}
