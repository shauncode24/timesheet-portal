import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { deleteEntry, updateEntry } from '../../api/timesheets.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DayProgressBar from '../../components/DayProgressBar.jsx';
import { EmptyState } from '../../components/PageState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import {
  MAX_DAY_MINUTES,
  MIN_DAY_MINUTES,
  USUAL_MAX_DAY_MINUTES,
  parseHours,
  toHours,
} from '../../utils/hours.js';
import AddEntryForm from './AddEntryForm.jsx';
import CopyPreviousDay from './CopyPreviousDay.jsx';
import DayActions from './DayActions.jsx';
import EntryRow from './EntryRow.jsx';
import ReviewNotice from './ReviewNotice.jsx';

const EDITABLE = ['draft', 'rejected'];
const fixed = (minutes) => toHours(minutes).toFixed(2);

export default function DayEditor({ day, onDirtyChange }) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState({}); // unsaved { hours, note } by entry id
  const [editing, setEditing] = useState(() => new Set());
  const [newHours, setNewHours] = useState('');
  const [newEntryDirty, setNewEntryDirty] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const editable = EDITABLE.includes(day.status);
  const hoursOf = (entry) => drafts[entry._id]?.hours ?? String(toHours(entry.minutes));
  const liveTotal =
    day.entries.reduce((sum, entry) => sum + (parseHours(hoursOf(entry)) ?? entry.minutes), 0) +
    (parseHours(newHours) ?? 0);
  const isOverCap = liveTotal > MAX_DAY_MINUTES;
  const needsMinimum = day.dayType === 'working' && liveTotal < MIN_DAY_MINUTES;
  const aboveUsual = liveTotal > USUAL_MAX_DAY_MINUTES;

  const dirty = day.entries.filter((entry) => {
    const draft = drafts[entry._id];
    if (!draft) return false;
    const hours = draft.hours === undefined ? entry.minutes : parseHours(draft.hours);
    const note = draft.note ?? entry.note ?? '';
    return hours !== entry.minutes || hours === null || note !== (entry.note ?? '');
  });
  const hasUnsavedChanges = newEntryDirty || dirty.length > 0;

  useEffect(() => {
    onDirtyChange(hasUnsavedChanges);
  }, [hasUnsavedChanges, onDirtyChange]);
  // Edits go with the editor, so leaving it (a day that fails to load) must not keep the warning.
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);
  const canSave =
    dirty.length > 0 && !isOverCap && dirty.every((entry) => parseHours(hoursOf(entry)) !== null);

  // Merges a change into the entry's draft; undefined discards it.
  const setDraft = (id) => (change) =>
    setDrafts((current) => {
      const next = { ...current };
      if (change === undefined) delete next[id];
      else next[id] = { ...next[id], ...change };
      return next;
    });
  const setEditingOf = (id, on) =>
    setEditing((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const save = useMutation({
    mutationFn: () =>
      Promise.all(
        dirty.map((entry) =>
          updateEntry(entry._id, {
            minutes: parseHours(hoursOf(entry)),
            note: drafts[entry._id].note ?? entry.note ?? '',
          }),
        ),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setDrafts({});
      setEditing(new Set());
    },
  });

  const remove = useMutation({
    mutationFn: (entry) => deleteEntry(entry._id),
    onSuccess: (result, entry) => {
      setDraft(entry._id)(undefined);
      setEditingOf(entry._id, false);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['timesheet'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onSettled: () => setDeleting(null),
  });

  const overBy = fixed(liveTotal - MAX_DAY_MINUTES);
  const aboveBy = fixed(liveTotal - USUAL_MAX_DAY_MINUTES);
  const underBy = fixed(MIN_DAY_MINUTES - liveTotal);

  return (
    <div className="space-y-4">
      <ReviewNotice day={day} />

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="eyebrow">
            Entries
            {day.dayType !== 'working' && (
              <span className="ml-2 tracking-normal text-ink-muted normal-case">
                {day.dayType} · entries optional
              </span>
            )}
          </h2>
          <StatusBadge status={day.status}>
            {day.status}
            {editable && ' · editable'}
          </StatusBadge>
        </div>

        {day.entries.length === 0 ? (
          <EmptyState>No entries on this day.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Entries of the day</caption>
              <thead className="border-b border-line">
                <tr>
                  <th scope="col">Project</th>
                  <th scope="col">Task</th>
                  <th scope="col">Hours</th>
                  <th scope="col">Note</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {day.entries.map((entry) => (
                  <EntryRow
                    key={entry._id}
                    entry={entry}
                    editable={editable}
                    isEditing={editing.has(entry._id)}
                    draft={drafts[entry._id]}
                    onDraftChange={setDraft(entry._id)}
                    onEdit={() => setEditingOf(entry._id, true)}
                    onCancel={() => {
                      setDraft(entry._id)(undefined);
                      setEditingOf(entry._id, false);
                    }}
                    onDelete={() => setDeleting(entry)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {editable &&
          (day.dateError ? (
            <p className="mt-4 text-sm text-ink-muted">{day.dateError.message}</p>
          ) : (
            <>
              <AddEntryForm
                date={day.workDate}
                hours={newHours}
                onHoursChange={setNewHours}
                isOverCap={isOverCap}
                onDirtyChange={setNewEntryDirty}
              />
              <CopyPreviousDay date={day.workDate} />
            </>
          ))}
      </div>

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="eyebrow">Day total: {fixed(liveTotal)} h</h2>
          {isOverCap ? (
            <p role="alert" className="text-sm font-semibold text-danger">
              {overBy} h over the 24 h a day can hold
            </p>
          ) : aboveUsual ? (
            <p className="text-sm font-semibold text-warning">
              {aboveBy} h above the usual 10 h. You can still save and submit.
            </p>
          ) : needsMinimum ? (
            editable && (
              <p className="text-sm font-semibold text-warning">
                {underBy} h below the usual 8 h. You can still save and submit.
              </p>
            )
          ) : (
            liveTotal > 0 && (
              <p className="text-sm font-semibold text-success">Within the 8 to 10 h range</p>
            )
          )}
        </div>
        <DayProgressBar minutes={liveTotal} />
        <DayActions
          day={day}
          hasUnsaved={hasUnsavedChanges}
          canSave={canSave}
          isSaving={save.isPending}
          onSave={() => save.mutate()}
          saveError={save.error?.message}
        />
      </div>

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
