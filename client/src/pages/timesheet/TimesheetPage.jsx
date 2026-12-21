import { useQuery } from '@tanstack/react-query';
import { useBlocker, useSearchParams } from 'react-router';
import { useEffect, useState } from 'react';
import { fetchDay, fetchWeek } from '../../api/timesheets.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { ErrorState, Loading } from '../../components/PageState.jsx';
import WeekStrip from '../../components/WeekStrip.jsx';
import { addDays, formatDate, isDateString, today, weekStart } from '../../utils/dates.js';
import DayEditor from './DayEditor.jsx';

export default function TimesheetPage() {
  const [params, setParams] = useSearchParams();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const blocker = useBlocker(hasUnsavedChanges);
  const requested = params.get('date');
  const date = isDateString(requested) ? requested : today();
  const start = weekStart(date);

  const week = useQuery({ queryKey: ['timesheet', 'week', start], queryFn: () => fetchWeek(start) });
  const day = useQuery({ queryKey: ['timesheet', 'day', date], queryFn: () => fetchDay(date) });

  const select = (value) => {
    if (isDateString(value)) setParams({ date: value });
  };

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const preventUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', preventUnload);
    return () => window.removeEventListener('beforeunload', preventUnload);
  }, [hasUnsavedChanges]);

  return (
    <section className="space-y-4">
      <PageHeader
        title="Timesheet"
        subtitle={formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      >
        <button type="button" className="btn" aria-label="Previous week" onClick={() => select(addDays(date, -7))}>
          ‹
        </button>
        <button type="button" className="btn" onClick={() => select(today())}>
          Today
        </button>
        <button type="button" className="btn" aria-label="Next week" onClick={() => select(addDays(date, 7))}>
          ›
        </button>
      </PageHeader>

      {week.isPending && <Loading label="Loading week…" />}
      {week.error && <ErrorState error={week.error} onRetry={week.refetch} />}
      {week.data && <WeekStrip days={week.data} selected={date} onSelect={select} />}

      {day.isPending && <Loading />}
      {day.error && <ErrorState error={day.error} onRetry={day.refetch} />}
      {/* The key drops unsaved values when the date changes. */}
      {day.data && <DayEditor key={date} day={day.data} onDirtyChange={setHasUnsavedChanges} />}
      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Unsaved changes"
          message="Your timesheet changes will be lost if you leave this page."
          cancelLabel="Stay and continue editing"
          confirmLabel="Discard changes"
          isDanger
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </section>
  );
}
