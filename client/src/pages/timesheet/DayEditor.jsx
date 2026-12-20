import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { deleteEntry } from '../../api/timesheets.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DayProgressBar from '../../components/DayProgressBar.jsx';
import { EmptyState } from '../../components/PageState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate } from '../../utils/dates.js';
import { MAX_DAY_MINUTES, MIN_DAY_MINUTES, parseHours, toHours } from '../../utils/hours.js';
import AddEntryForm from './AddEntryForm.jsx';
import CopyPreviousDay from './CopyPreviousDay.jsx';
import DayActions from './DayActions.jsx';
import EntryRow from './EntryRow.jsx';
import ReviewNotice from './ReviewNotice.jsx';

const EDITABLE = ['draft', 'rejected'];

export default function DayEditor({ day }) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState({}); // unsaved { hours, note } by entry id
  const [newHours, setNewHours] = useState('');
  const [deleting, setDeleting] = useState(null);

  const editable = EDITABLE.includes(day.status);
  const liveTotal =
    day.entries.reduce(
      (sum, entry) => sum + (parseHours(drafts[entry._id]?.hours) ?? entry.minutes),
      0,
    ) + (parseHours(newHours) ?? 0);
  const isOverCap = liveTotal > MAX_DAY_MINUTES;
  const needsMinimum = day.dayType === 'working' && liveTotal < MIN_DAY_MINUTES;

  const remove = useMutation({
    mutationFn: (entry) => deleteEntry(entry._id),
    onSuccess: (result, entry) => {
      setDraft(entry._id)(undefined);
      return queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
    onSettled: () => setDeleting(null),
  });

  // Merges a change into the entry's draft; undefined discards it.
  const setDraft = (id) => (change) =>
    setDrafts((current) => {
      const next = { ...current };
      if (change === undefined) delete next[id];
      else next[id] = { ...next[id], ...change };
      return next;
    });

  return (
    <div className="space-y-4">
      <ReviewNotice day={day} />
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">
            {formatDate(day.workDate, { weekday: 'long', day: 'numeric', month: 'long' })}
            {day.dayType !== 'working' && (
              <span className="text-sm font-normal text-ink-muted"> ({day.dayType})</span>
            )}
          </h2>
          <StatusBadge status={day.status} />
        </div>
        <p className="text-2xl font-semibold">{toHours(liveTotal)} hours</p>
        <DayProgressBar minutes={liveTotal} />
        {isOverCap && (
          <p role="alert" className="text-sm text-danger">
            A day cannot have more than 10 hours. Reduce the hours to save.
          </p>
        )}
        {editable && needsMinimum && (
          <p className="text-sm text-warning">Below the 8 hours needed to submit a working day.</p>
        )}
      </div>

      {day.entries.length === 0 ? (
        <EmptyState>No entries on this day.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {day.entries.map((entry) => (
            <EntryRow
              key={entry._id}
              entry={entry}
              editable={editable}
              draft={drafts[entry._id]}
              onDraftChange={setDraft(entry._id)}
              isOverCap={isOverCap}
              onDelete={() => setDeleting(entry)}
            />
          ))}
        </ul>
      )}

      {editable &&
        (day.dateError ? (
          <p className="text-sm text-ink-muted">{day.dateError.message}</p>
        ) : (
          <>
            <CopyPreviousDay date={day.workDate} />
            <AddEntryForm
              date={day.workDate}
              hours={newHours}
              onHoursChange={setNewHours}
              isOverCap={isOverCap}
            />
          </>
        ))}

      <DayActions day={day} hasUnsaved={newHours !== '' || Object.keys(drafts).length > 0} />

      {deleting && (
        <ConfirmDialog
          title="Delete entry"
          message={`Delete ${toHours(deleting.minutes)} hours on ${deleting.project.code} · ${deleting.task.name}?`}
          confirmLabel="Delete"
          isDanger
          isBusy={remove.isPending}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
