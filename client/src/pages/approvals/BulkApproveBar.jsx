import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { bulkApprove } from '../../api/approvals.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { useToast } from '../../hooks/useToast.js';
import { formatDate } from '../../utils/dates.js';

// `selected` is the list of queue rows that are ticked.
export default function BulkApproveBar({ selected, onDone }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirming, setConfirming] = useState(false);
  const [failures, setFailures] = useState([]);

  const approve = useMutation({
    mutationFn: () =>
      bulkApprove(
        selected.map((row) => ({ employeeId: row.employee._id, workDate: row.workDate })),
      ),
    onSuccess: ({ results }) => {
      // Results come back in the order sent, which gives each failure its name.
      const failed = results.flatMap((result, index) =>
        result.approved ? [] : [{ ...result, name: selected[index].employee.name }],
      );
      setFailures(failed);
      const count = results.length - failed.length;
      if (count > 0) showToast(`Approved ${count} day(s)`, 'success');
      onDone();
    },
    onSettled: () => {
      setConfirming(false);
      return queryClient.invalidateQueries({ queryKey: ['approvals'] });
    },
  });

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn btn-primary"
        disabled={selected.length === 0}
        onClick={() => setConfirming(true)}
      >
        Approve selected ({selected.length})
      </button>

      {failures.length > 0 && (
        <div role="alert" className="card border-danger text-sm">
          <p className="mb-1 font-semibold">Not approved:</p>
          <ul className="list-disc pl-5">
            {failures.map((item) => (
              <li key={`${item.employeeId}:${item.workDate}`}>
                {item.name}, {formatDate(item.workDate)}: {item.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {confirming && (
        <ConfirmDialog
          title="Approve selected days"
          message={`Approve ${selected.length} day(s)? Approved days are locked.`}
          confirmLabel="Approve"
          isBusy={approve.isPending}
          onConfirm={() => approve.mutate()}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
