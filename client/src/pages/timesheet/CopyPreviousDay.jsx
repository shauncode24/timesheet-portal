import { useMutation, useQueryClient } from '@tanstack/react-query';
import { copyPreviousDay } from '../../api/timesheets.js';
import { useToast } from '../../hooks/useToast.js';
import { formatDate } from '../../utils/dates.js';

export default function CopyPreviousDay({ date }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const copy = useMutation({
    mutationFn: () => copyPreviousDay(date),
    onSuccess: ({ from, copied }) => {
      if (copied > 0) {
        showToast(`Copied ${copied} from ${formatDate(from)}`, 'success');
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['timesheet'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });
  const skipped = copy.data?.skipped ?? [];

  return (
    <div className="mt-4 space-y-2">
      <button type="button" className="btn" disabled={copy.isPending} onClick={() => copy.mutate()}>
        {copy.isPending ? 'Copying…' : 'Copy previous working day'}
      </button>
      {skipped.length > 0 && (
        <div role="status" className="card border-warning text-sm">
          <p className="mb-1 font-semibold">Not copied:</p>
          <ul className="list-disc pl-5">
            {skipped.map((item) => (
              <li key={`${item.project}:${item.task}`}>
                {item.project} · {item.task}: {item.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
