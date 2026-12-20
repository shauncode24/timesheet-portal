import { useMutation, useQueryClient } from '@tanstack/react-query';
import { recallDay, submitDay } from '../../api/timesheets.js';
import { useToast } from '../../hooks/useToast.js';
import { MAX_DAY_MINUTES, MIN_DAY_MINUTES } from '../../utils/hours.js';

// Why the day cannot be submitted yet, or null. The server checks the same rules (BR-04).
function blockedReason({ day, hasUnsaved }) {
  if (hasUnsaved) return 'Save or add your changes before submitting.';
  if (day.totalMinutes > MAX_DAY_MINUTES) return 'A day cannot have more than 10 hours.';
  if (day.dayType === 'working' && day.totalMinutes < MIN_DAY_MINUTES) {
    return 'At least 8 hours are needed to submit a working day.';
  }
  if (day.totalMinutes === 0) return 'Add at least one entry before submitting.';
  return null;
}

export default function DayActions({ day, hasUnsaved }) {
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

  if (day.status === 'approved') {
    return <p className="text-sm text-success">This day is approved and locked.</p>;
  }

  if (day.status === 'submitted') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn"
          disabled={change.isPending}
          onClick={() => change.mutate({ run: recallDay, done: 'Day recalled' })}
        >
          Recall
        </button>
        <p className="text-sm text-ink-muted">Waiting for review.</p>
      </div>
    );
  }

  const reason = blockedReason({ day, hasUnsaved });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className="btn btn-primary"
        disabled={Boolean(reason) || change.isPending}
        aria-describedby={reason ? 'submit-reason' : undefined}
        onClick={() => change.mutate({ run: submitDay, done: 'Day submitted' })}
      >
        {day.status === 'rejected' ? 'Resubmit day' : 'Submit day'}
      </button>
      {reason && (
        <p id="submit-reason" className="text-sm text-ink-muted">
          {reason}
        </p>
      )}
    </div>
  );
}
