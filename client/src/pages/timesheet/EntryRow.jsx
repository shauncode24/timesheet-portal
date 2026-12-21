import HoursInput from '../../components/HoursInput.jsx';
import { HOURS_MESSAGE, parseHours, toHours } from '../../utils/hours.js';

// A table row. `draft` holds unsaved edits: the parent keeps them to total the hours, block
// submit and save them together.
export default function EntryRow({
  entry,
  editable,
  isEditing,
  draft,
  onDraftChange,
  onEdit,
  onCancel,
  onDelete,
}) {
  const shownHours = draft?.hours ?? String(toHours(entry.minutes));
  const note = draft?.note ?? entry.note ?? '';
  const invalid = parseHours(shownHours) === null;
  const title = `${entry.project.code} · ${entry.task.name}`;

  return (
    <tr className="border-b border-line/70 last:border-b-0">
      <td>
        {entry.project.code} · {entry.project.name}
      </td>
      <td>{entry.task.name}</td>
      {isEditing ? (
        <>
          <td className="w-28">
            <HoursInput
              aria-label={`Hours for ${title}`}
              aria-invalid={invalid ? true : undefined}
              value={shownHours}
              onChange={(event) => onDraftChange({ hours: event.target.value })}
            />
            {invalid && <p className="mt-1 text-xs text-danger">{HOURS_MESSAGE}</p>}
          </td>
          <td>
            <input
              className="input"
              aria-label={`Note for ${title}`}
              maxLength={500}
              value={note}
              onChange={(event) => onDraftChange({ note: event.target.value })}
            />
          </td>
        </>
      ) : (
        <>
          <td className="font-semibold tabular-nums">{toHours(entry.minutes).toFixed(2)}</td>
          <td className="max-w-56 break-words text-ink-muted">{entry.note || '—'}</td>
        </>
      )}
      <td>
        {editable && (
          <div className="flex justify-end gap-2">
            {isEditing ? (
              <button type="button" className="btn" onClick={onCancel} aria-label={`Cancel editing ${title}`}>
                Cancel
              </button>
            ) : (
              <button type="button" className="btn" onClick={onEdit} aria-label={`Edit ${title}`}>
                Edit
              </button>
            )}
            <button type="button" className="btn" onClick={onDelete} aria-label={`Delete ${title}`}>
              Delete
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
