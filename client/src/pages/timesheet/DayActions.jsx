import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recallDay, submitDay } from '../../api/timesheets.js';
import { useToast } from '../../hooks/useToast.js';
import { MAX_DAY_MINUTES, MIN_DAY_MINUTES, toHours } from '../../utils/hours.js';

// Why the day cannot be submitted yet, or null. The server checks the same rules (BR-04).
function blockedReason({ day, hasUnsaved }) {
  if (hasUnsaved) return 'Save or add your changes before submitting.';
  const outOfRange =
    day.totalMinutes > MAX_DAY_MINUTES ||
    (day.dayType === 'working' && day.totalMinutes < MIN_DAY_MINUTES);
  if (outOfRange) {
    return `Submit is disabled until the total is between ${toHours(MIN_DAY_MINUTES).toFixed(2)} and ${toHours(MAX_DAY_MINUTES).toFixed(2)} h.`;
  }
  if (day.totalMinutes === 0) return 'Add at least one entry before submitting.';
  return null;
}

// The footer of the day-total card: Save and Submit, or Recall.
export default function DayActions({ day, hasUnsaved, canSave, isSaving, onSave, saveError }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const change = useMutation({
    mutationFn: ({ run }) => run(day.workDate),
    onSuccess: (result, { done }) => {
      showToast(done, 'success');
      return queryClient.invalidateQueries({ queryKey: ['timesheet'] });
    },
    // The day may have changed elsewhere, so show its real state.
    onError: () => queryClient.invalidateQueries({ queryKey: ['timesheet'] }),
  });

  const footer = 'mt-5 flex flex-wrap items-center justify-between gap-3';

  if (day.status === 'approved') {
    return (
      <div className={footer}>
        <p className="text-sm text-success">This day is approved and locked.</p>
      </div>
    );
  }

  if (day.status === 'submitted') {
    return (
      <div className={footer}>
        <p className="text-sm text-ink-muted">Waiting for review.</p>
        <button
          type="button"
          className="btn"
          disabled={change.isPending}
          onClick={() => change.mutate({ run: recallDay, done: 'Day recalled' })}
        >
          Recall
        </button>
      </div>
    );
  }

  const reason = blockedReason({ day, hasUnsaved });

  return (
    <div className={footer}>
      <div>
        {reason && (
          <p id="submit-reason" className="text-sm text-ink-muted">
            {reason}
          </p>
        )}
        {saveError && (
          <p role="alert" className="text-sm text-danger">
            {saveError}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn" disabled={!canSave || isSaving} onClick={onSave}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={Boolean(reason) || change.isPending}
          aria-describedby={reason ? 'submit-reason' : undefined}
          onClick={() => change.mutate({ run: submitDay, done: 'Day submitted' })}
        >
          {day.status === 'rejected' ? 'Resubmit day' : 'Submit day'}
        </button>
      </div>
    </div>
  );
}
