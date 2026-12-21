import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchReviewDay, reviewDay } from '../../api/approvals.js';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { formatDate } from '../../utils/dates.js';
import { toHours } from '../../utils/hours.js';

const fixed = (minutes) => (minutes / 60).toFixed(2);

export default function ReviewDrawer({ item, onClose }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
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
    onError: (error) => setProblem(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['approvals'] }),
  });

  // BR-12: 5 to 500 characters.
  const withReason = (action, field) => {
    const length = text.trim().length;
    if (length < 5 || length > 500) return setProblem('Write 5 to 500 characters');
    setProblem('');
    return review.mutate({ action, extra: { [field]: text.trim() } });
  };

  const data = day.data;
  const isReopen = data?.status === 'approved' && user.role === 'admin';

  return (
    <aside className="card p-6">
      {day.isPending && <Loading />}
      {day.error && <ErrorState error={day.error} onRetry={day.refetch} />}
      {data && (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow !text-[15px]">{name}</p>
              <p className="text-ink-muted">
                {formatDate(data.workDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <StatusBadge status={data.status} />
          </div>

          {data.entries.length === 0 ? (
            <EmptyState>No entries on this day.</EmptyState>
          ) : (
            <div className="rounded-lg border border-line">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Entries of the day</caption>
                <thead className="border-b border-line">
                  <tr>
                    <th scope="col">Project</th>
                    <th scope="col">Task</th>
                    <th scope="col" className="text-right">Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((entry) => (
                    <tr key={entry._id} className="border-b border-line">
                      <td>{entry.project.code}</td>
                      <td>{entry.task.name}</td>
                      <td className="text-right font-semibold tabular-nums">{fixed(entry.minutes)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="eyebrow">Total</td>
                    <td />
                    <td className="text-right font-semibold tabular-nums">{fixed(data.totalMinutes)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {data.reviewComment && (
            <p className="text-sm break-words">Review comment: {data.reviewComment}</p>
          )}

          {(data.status === 'submitted' || isReopen) && (
            <>
              <div>
                <label htmlFor="review-text" className="mb-2 block text-sm font-semibold">
                  {isReopen
                    ? 'Reason for reopening (5 to 500 characters)'
                    : 'Rejection comment (5 to 500 characters, required to reject)'}
                </label>
                <textarea
                  id="review-text"
                  rows={3}
                  className="input"
                  placeholder={isReopen ? 'Why is it reopened?' : 'Explain what needs to change'}
                  value={text}
                  aria-invalid={problem ? true : undefined}
                  onChange={(event) => setText(event.target.value)}
                />
                {problem && <p className="mt-1 text-xs text-danger">{problem}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {isReopen ? (
                  <button
                    type="button"
                    className="btn btn-primary col-span-2"
                    disabled={review.isPending}
                    onClick={() => withReason('reopen', 'reason')}
                  >
                    Reopen day
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={review.isPending}
                      onClick={() => review.mutate({ action: 'approve' })}
                    >
                      Approve day
                    </button>
                    <button
                      type="button"
                      className="btn"
                      disabled={review.isPending}
                      onClick={() => withReason('reject', 'comment')}
                    >
                      Reject with comment
                    </button>
                  </>
                )}
              </div>
            </>
          )}
          <p className="text-xs text-ink-muted">Total {toHours(data.totalMinutes)} hours, {data.dayType} day</p>
        </div>
      )}
    </aside>
  );
}