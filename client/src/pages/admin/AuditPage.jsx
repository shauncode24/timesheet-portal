import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAuditLogs } from '../../api/audit.js';
import { fetchAllEmployees } from '../../api/employees.js';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { AUDIT_ACTION_LABELS, ENTITY_TYPE_LABELS } from '../../utils/auditActions.js';
import { ORG_TIMEZONE } from '../../utils/dates.js';

const NO_FILTERS = { action: '', entityType: '', actorId: '', from: '', to: '' };

const format = (value, options) =>
  new Intl.DateTimeFormat('en-GB', { ...options, hourCycle: 'h23', timeZone: ORG_TIMEZONE }).format(
    new Date(value),
  );
const shortTime = (value) =>
  format(value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const longTime = (value) =>
  `${format(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} IST`;

// Which badge colour an action gets: green for approvals, red for rejections, blue for reopening.
function badgeFor(action) {
  if (action === 'day.approved') return 'approved';
  if (action === 'day.rejected' || action === 'login_failed') return 'rejected';
  if (action === 'day.reopened') return 'submitted';
  return 'draft';
}

const show = (value) => (value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value));

function Snapshot({ title, value, tone }) {
  if (!value) return null;
  return (
    <div className={`rounded-lg p-3 ${tone}`}>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <div className="font-mono text-xs leading-relaxed break-words">
        {Object.entries(value).map(([key, item]) => (
          <p key={key}>
            {key}: {show(item)}
          </p>
        ))}
      </div>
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
    { key: 'createdAt', label: 'Time (IST)', render: (row) => shortTime(row.createdAt) },
    { key: 'actor', label: 'Actor', render: (row) => row.actor ?? '—' },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <span className={`badge badge-${badgeFor(row.action)}`} title={AUDIT_ACTION_LABELS[row.action]}>
          {row.action.replace('_', ' ')}
        </span>
      ),
    },
    { key: 'entityType', label: 'Entity', render: (row) => ENTITY_TYPE_LABELS[row.entityType] ?? row.entityType },
    { key: 'subject', label: 'Subject', render: (row) => row.subject ?? '—' },
    {
      key: 'details',
      label: '',
      render: (row) => (
        <button
          type="button"
          className="btn"
          aria-expanded={open?._id === row._id}
          onClick={() => setOpen(open?._id === row._id ? null : row)}
          aria-label={`Details of ${AUDIT_ACTION_LABELS[row.action]}, ${shortTime(row.createdAt)}`}
        >
          View
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-5">
      <PageHeader title="Audit log" subtitle="Append-only record of every audited action" />

      <div className="flex flex-wrap items-end gap-3">
        <FormField label="Entity" className="w-40">
          <select className="input" value={filters.entityType} onChange={setFilter('entityType')}>
            <option value="">All</option>
            <Options labels={ENTITY_TYPE_LABELS} />
          </select>
        </FormField>
        <FormField label="Actor" error={employees.error?.message} className="w-44">
          <select className="input" value={filters.actorId} onChange={setFilter('actorId')}>
            <option value="">Anyone</option>
            {employees.data?.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Action" className="w-52">
          <select className="input" value={filters.action} onChange={setFilter('action')}>
            <option value="">All actions</option>
            <Options labels={AUDIT_ACTION_LABELS} />
          </select>
        </FormField>
        <FormField label="From" className="w-40">
          <input type="date" className="input" value={filters.from} onChange={setFilter('from')} />
        </FormField>
        <FormField label="To" className="w-40">
          <input type="date" className="input" value={filters.to} onChange={setFilter('to')} />
        </FormField>
      </div>

      <div className={`grid items-start gap-5 ${open ? 'lg:grid-cols-[1.7fr_1fr]' : ''}`}>
        <DataTable
          caption="Audit log, newest first"
          columns={columns}
          rows={list.data?.items ?? []}
          rowClass={(row) => (open?._id === row._id ? 'bg-accent-soft' : '')}
          meta={list.data?.meta}
          onPageChange={setPage}
          isLoading={list.isPending}
          error={list.error}
          onRetry={list.refetch}
          emptyMessage="No records match these filters."
        />

        {open && (
          <aside className="card space-y-3" aria-label="Record details">
            <div className="flex items-start justify-between gap-3">
              <p className="eyebrow !text-[15px] break-all">{open.action.replace('_', ' ')}</p>
              <button
                type="button"
                className="text-sm text-ink-muted underline"
                onClick={() => setOpen(null)}
              >
                Close
              </button>
            </div>
            <p className="text-sm text-ink-muted">
              {open.actor && `${open.actor} · `}
              {longTime(open.createdAt)}
              {open.subject && ` · about ${open.subject}`}
            </p>
            {open.reason && <p className="text-sm break-words text-ink-muted">Reason: “{open.reason}”</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Snapshot title="Before" value={open.before} tone="bg-danger-wash" />
              <Snapshot title="After" value={open.after} tone="bg-success-soft/40" />
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
