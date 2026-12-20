import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { fetchReviewDay, reviewDay } from '../../api/approvals.js';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { formatDate } from '../../utils/dates.js';
import { applyServerErrors } from '../../utils/formErrors.js';
import { toHours } from '../../utils/hours.js';

const REASON_FORMS = {
  reject: { field: 'comment', label: 'Why is it rejected?', button: 'Reject day' },
  reopen: { field: 'reason', label: 'Why is it reopened?', button: 'Reopen day' },
};

// BR-12: 5 to 500 characters.
const reasonRules = {
  validate: (value) => {
    const { length } = value.trim();
    return (length >= 5 && length <= 500) || 'Write 5 to 500 characters';
  },
};

function ReasonForm({ action, isBusy, onSubmit, onCancel }) {
  const { field, label, button } = REASON_FORMS[action];
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: { [field]: '' } });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) =>
        onSubmit(values, (error) => applyServerErrors(error, setError, [field])),
      )}
      className="space-y-2"
    >
      <FormField label={label} error={errors[field]?.message ?? errors.root?.message}>
        <textarea rows={3} className="input" {...register(field, reasonRules)} />
      </FormField>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-danger" disabled={isBusy}>
          {button}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function ReviewDrawer({ item, onClose }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [reasonAction, setReasonAction] = useState(null);
  const { _id: employeeId, name } = item.employee;

  const day = useQuery({
    queryKey: ['approvals', 'day', employeeId, item.workDate],
    queryFn: () => fetchReviewDay(employeeId, item.workDate),
  });

  const review = useMutation({
    mutationFn: ({ action, extra }) =>
      reviewDay(action, { employeeId, workDate: item.workDate, ...extra }),
    onSuccess: (result) => {
      showToast(result.status === 'draft' ? 'Day reopened' : `Day ${result.status}`, 'success');
      onClose();
    },
    // Also after a failure: someone else may have acted on the day.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });

  return (
    <Modal title={name} onClose={onClose} variant="drawer">
      {day.isPending && <Loading />}
      {day.error && <ErrorState error={day.error} onRetry={day.refetch} />}
      {day.data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold">
              {formatDate(day.data.workDate, { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
            <StatusBadge status={day.data.status} />
          </div>
          <p className="text-sm text-ink-muted">
            {toHours(day.data.totalMinutes)} hours, {day.data.dayType} day
          </p>

          {day.data.entries.length === 0 ? (
            <EmptyState>No entries on this day.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {day.data.entries.map((entry) => (
                <li key={entry._id} className="py-2 text-sm">
                  <p className="flex justify-between gap-2 font-medium">
                    <span>
                      {entry.project.code} · {entry.task.name}
                    </span>
                    <span>{toHours(entry.minutes)}h</span>
                  </p>
                  {entry.note && <p className="break-words text-ink-muted">{entry.note}</p>}
                </li>
              ))}
            </ul>
          )}

          {day.data.reviewComment && (
            <p className="text-sm break-words">Review comment: {day.data.reviewComment}</p>
          )}

          {reasonAction ? (
            <ReasonForm
              action={reasonAction}
              isBusy={review.isPending}
              onCancel={() => setReasonAction(null)}
              onSubmit={(extra, onError) =>
                review.mutate({ action: reasonAction, extra }, { onError })
              }
            />
          ) : (
            <div className="flex gap-2">
              {day.data.status === 'submitted' && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={review.isPending}
                    onClick={() => review.mutate({ action: 'approve' })}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setReasonAction('reject')}
                  >
                    Reject
                  </button>
                </>
              )}
              {day.data.status === 'approved' && user.role === 'admin' && (
                <button type="button" className="btn" onClick={() => setReasonAction('reopen')}>
                  Reopen
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
