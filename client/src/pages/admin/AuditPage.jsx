import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAuditLogs } from '../../api/audit.js';
import { fetchAllEmployees } from '../../api/employees.js';
import PageHeader from '../../components/PageHeader.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { AUDIT_ACTION_LABELS, ENTITY_TYPE_LABELS } from '../../utils/auditActions.js';
import { ORG_TIMEZONE } from '../../utils/dates.js';

const NO_FILTERS = { action: '', entityType: '', actorId: '', from: '', to: '' };

const formatTime = (value) =>
  new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: ORG_TIMEZONE,
  }).format(new Date(value));

function Snapshot({ title, value }) {
  if (!value) return null;
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <pre className="overflow-x-auto rounded-md bg-surface-muted p-2 text-xs">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

function Options({ labels }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export default function AuditPage() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);

  const list = useQuery({
    queryKey: ['audit', filters, page],
    queryFn: () => fetchAuditLogs({ ...filters, page }),
    placeholderData: keepPreviousData,
  });
  const employees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });

  const setFilter = (name) => (event) => {
    setFilters((current) => ({ ...current, [name]: event.target.value }));
    setPage(1);
  };

  const columns = [
    { key: 'createdAt', label: 'When', render: (row) => formatTime(row.createdAt) },
    { key: 'action', label: 'Action', render: (row) => AUDIT_ACTION_LABELS[row.action] },
    { key: 'actor', label: 'By' },
    { key: 'subject', label: 'About' },
    {
      key: 'details',
      label: 'Details',
      render: (row) => (
        <button
          type="button"
          className="btn"
          onClick={() => setOpen(row)}
          aria-label={`Details of ${AUDIT_ACTION_LABELS[row.action]}, ${formatTime(row.createdAt)}`}
        >
          View
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <PageHeader title="Audit log" />

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <FormField label="Action">
          <select className="input" value={filters.action} onChange={setFilter('action')}>
            <option value="">All</option>
            <Options labels={AUDIT_ACTION_LABELS} />
          </select>
        </FormField>
        <FormField label="Record type">
          <select className="input" value={filters.entityType} onChange={setFilter('entityType')}>
            <option value="">All</option>
            <Options labels={ENTITY_TYPE_LABELS} />
          </select>
        </FormField>
        <FormField label="Done by" error={employees.error?.message}>
          <select className="input" value={filters.actorId} onChange={setFilter('actorId')}>
            <option value="">Anyone</option>
            {employees.data?.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="From">
          <input type="date" className="input" value={filters.from} onChange={setFilter('from')} />
        </FormField>
        <FormField label="To">
          <input type="date" className="input" value={filters.to} onChange={setFilter('to')} />
        </FormField>
      </div>

      <DataTable
        caption="Audit log, newest first"
        columns={columns}
        rows={list.data?.items ?? []}
        meta={list.data?.meta}
        onPageChange={setPage}
        isLoading={list.isPending}
        error={list.error}
        onRetry={list.refetch}
        emptyMessage="No records match these filters."
      />

      {open && (
        <Modal
          title={AUDIT_ACTION_LABELS[open.action]}
          onClose={() => setOpen(null)}
          variant="drawer"
        >
          <div className="space-y-3">
            <p className="text-sm text-ink-muted">
              {formatTime(open.createdAt)}
              {open.actor && `, by ${open.actor}`}
              {open.subject && `, about ${open.subject}`}
            </p>
            {open.reason && <p className="text-sm break-words">Reason: {open.reason}</p>}
            <Snapshot title="Before" value={open.before} />
            <Snapshot title="After" value={open.after} />
          </div>
        </Modal>
      )}
    </section>
  );
}
