import { useMutation } from '@tanstack/react-query';
import { downloadCsv } from '../api/reports.js';

export default function CsvExportButton({ path, filters, filename, disabled }) {
  const download = useMutation({ mutationFn: () => downloadCsv(path, filters, filename) });

  return (
    <button
      type="button"
      className="btn"
      disabled={disabled || download.isPending}
      onClick={() => download.mutate()}
    >
      {download.isPending ? 'Preparing…' : 'Export CSV'}
    </button>
  );
}
