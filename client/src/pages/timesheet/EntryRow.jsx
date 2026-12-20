import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateEntry } from '../../api/timesheets.js';
import FormField from '../../components/FormField.jsx';
import HoursInput from '../../components/HoursInput.jsx';
import { HOURS_MESSAGE, parseHours, toHours } from '../../utils/hours.js';

// `draft` holds unsaved edits. The parent keeps them, to total the hours and block submit.
export default function EntryRow({ entry, editable, draft, onDraftChange, isOverCap, onDelete }) {
  const queryClient = useQueryClient();
  const shownHours = draft?.hours ?? String(toHours(entry.minutes));
  const note = draft?.note ?? entry.note ?? '';
  const minutes = parseHours(shownHours);
  const isDirty = draft !== undefined;

  const save = useMutation({
    mutationFn: () => updateEntry(entry._id, { minutes, note }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      onDraftChange(undefined);
    },
  });

  const title = `${entry.project.code} · ${entry.task.name}`;

  return (
    <li className="card">
      <p className="mb-2 text-sm font-semibold">
        {title} <span className="font-normal text-ink-muted">({entry.project.name})</span>
      </p>

      {!editable ? (
        <p className="text-sm">
          {toHours(entry.minutes)} hours
          {entry.note && <span className="text-ink-muted"> — {entry.note}</span>}
        </p>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
          className="grid items-start gap-2 sm:grid-cols-[7rem_1fr_auto]"
        >
          <FormField label="Hours" error={minutes === null ? HOURS_MESSAGE : undefined}>
            <HoursInput
              value={shownHours}
              onChange={(event) => onDraftChange({ hours: event.target.value })}
            />
          </FormField>
          <FormField label="Note" error={save.error?.message}>
            <input
              className="input"
              maxLength={500}
              value={note}
              onChange={(event) => onDraftChange({ note: event.target.value })}
            />
          </FormField>
          <div className="flex gap-2 sm:mt-6">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!isDirty || minutes === null || isOverCap || save.isPending}
              aria-label={`Save ${title}`}
            >
              Save
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onDelete}
              aria-label={`Delete ${title}`}
            >
              Delete
            </button>
          </div>
        </form>
      )}
    </li>
  );
}
