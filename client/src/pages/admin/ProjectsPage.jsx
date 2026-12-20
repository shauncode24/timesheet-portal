import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchProjects, updateProject } from '../../api/projects.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useToast } from '../../hooks/useToast.js';
import { PROJECT_STATUS_LABELS } from '../../utils/projectStatus.js';
import MembersDialog from './MembersDialog.jsx';
import ProjectFormDialog from './ProjectFormDialog.jsx';
import TasksDialog from './TasksDialog.jsx';

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, project }

  const query = useDebouncedValue(filters);
  const list = useQuery({
    queryKey: ['projects', 'list', query, page],
    queryFn: () => fetchProjects({ ...query, page }),
    placeholderData: keepPreviousData,
  });

  const setFilter = (name) => (event) => {
    setFilters((current) => ({ ...current, [name]: event.target.value }));
    setPage(1);
  };

  const close = () => setDialog(null);

  const archive = useMutation({
    mutationFn: (project) => updateProject(project._id, { status: 'archived' }),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      showToast(`${project.code} archived`, 'success');
    },
    onSettled: close,
  });

  const action = (label, type, project) => (
    <button type="button" className="btn" onClick={() => setDialog({ type, project })}>
      {label}
    </button>
  );

  const columns = [
    { key: 'code', label: 'Code', sortValue: (row) => row.code },
    { key: 'name', label: 'Name', sortValue: (row) => row.name },
    {
      key: 'status',
      label: 'Status',
      sortValue: (row) => row.status,
      render: (row) => PROJECT_STATUS_LABELS[row.status],
    },
    { key: 'startDate', label: 'Start', sortValue: (row) => row.startDate },
    { key: 'endDate', label: 'End', sortValue: (row) => row.endDate },
    { key: 'members', label: 'Members', render: (row) => row.memberIds.length },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <span className="flex gap-2">
          {action('Edit', 'edit', row)}
          {action('Members', 'members', row)}
          {action('Tasks', 'tasks', row)}
          {row.status !== 'archived' && action('Archive', 'archive', row)}
        </span>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Projects</h1>
        <button type="button" className="btn btn-primary" onClick={() => setDialog({ type: 'edit' })}>
          New project
        </button>
      </div>

      <div className="card grid gap-3 sm:grid-cols-2">
        <FormField label="Search">
          <input
            type="search"
            className="input"
            placeholder="Name or code"
            value={filters.search}
            onChange={setFilter('search')}
          />
        </FormField>
        <FormField label="Status">
          <select className="input" value={filters.status} onChange={setFilter('status')}>
            <option value="">All</option>
            {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <DataTable
        caption="Projects"
        columns={columns}
        rows={list.data?.items ?? []}
        meta={list.data?.meta}
        onPageChange={setPage}
        isLoading={list.isPending}
        error={list.error}
        onRetry={list.refetch}
        emptyMessage="No projects match these filters."
      />

      {dialog?.type === 'edit' && <ProjectFormDialog project={dialog.project} onClose={close} />}
      {dialog?.type === 'members' && <MembersDialog project={dialog.project} onClose={close} />}
      {dialog?.type === 'tasks' && <TasksDialog project={dialog.project} onClose={close} />}
      {dialog?.type === 'archive' && (
        <ConfirmDialog
          title="Archive project"
          message={`No new time can be logged on ${dialog.project.code}. Past entries are kept.`}
          confirmLabel="Archive"
          isBusy={archive.isPending}
          onConfirm={() => archive.mutate(dialog.project)}
          onCancel={close}
        />
      )}
    </section>
  );
}
