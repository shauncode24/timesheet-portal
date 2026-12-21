import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchProjects } from '../../api/projects.js';
import DataTable from '../../components/DataTable.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { PROJECT_STATUS_LABELS } from '../../utils/projectStatus.js';
import ProjectDetails from './ProjectDetails.jsx';
import ProjectMembers from './ProjectMembers.jsx';
import ProjectTasks from './ProjectTasks.jsx';

export default function ProjectsPage() {
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState(null); // a project, or 'new'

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

  const items = list.data?.items ?? [];
  const creating = picked === 'new';
  // Until one is picked the first project shows; the list's copy is the fresh one.
  const project = creating
    ? null
    : (items.find((item) => item._id === picked?._id) ?? picked ?? items[0] ?? null);

  const columns = [
    {
      key: 'code',
      label: 'Project',
      sortValue: (row) => row.code,
      render: (row) => (
        <>
          <strong className="block">{row.code}</strong>
          <span className="text-ink-muted">{row.name}</span>
        </>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortValue: (row) => row.status,
      render: (row) => (
        <span className={`badge badge-${row.status}`}>{PROJECT_STATUS_LABELS[row.status]}</span>
      ),
    },
  ];

  return (
    <section className="space-y-5">
      <PageHeader title="Projects" subtitle="Manage projects, members and tasks · nothing is deleted, only archived">
        <button type="button" className="btn btn-primary" onClick={() => setPicked('new')}>
          New project
        </button>
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,0.9fr)_2.2fr]">
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="search"
              className="input"
              aria-label="Search projects"
              placeholder="Name or code"
              value={filters.search}
              onChange={setFilter('search')}
            />
            <select
              className="input w-auto"
              aria-label="Project status"
              value={filters.status}
              onChange={setFilter('status')}
            >
              <option value="">All</option>
              {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <DataTable
            caption="Projects"
            columns={columns}
            rows={items}
            rowClass={(row) => (project?._id === row._id ? 'bg-accent-soft' : '')}
            onRowClick={setPicked}
            meta={list.data?.meta}
            onPageChange={setPage}
            isLoading={list.isPending}
            error={list.error}
            onRetry={list.refetch}
            emptyMessage="No projects match these filters."
          />
        </div>

        <div className="space-y-5">
          {creating && <ProjectDetails key="new" onSaved={setPicked} />}
          {project && (
            <>
              <ProjectDetails key={project._id} project={project} onSaved={setPicked} />
              <ProjectMembers project={project} />
              <ProjectTasks project={project} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
