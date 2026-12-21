import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchApprovals } from '../../api/approvals.js';
import { fetchAllEmployees } from '../../api/employees.js';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { ORG_TIMEZONE, formatDate } from '../../utils/dates.js';
import BulkApproveBar from './BulkApproveBar.jsx';
import ReviewDrawer from './ReviewDrawer.jsx';

const DEFAULT_FILTERS = { status: 'submitted', employeeId: '', from: '', to: '' };

const submittedAt = (value) =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    hour12: false, timeZone: ORG_TIMEZONE,
  })
    .format(new Date(value))
    .replace(/^(\w+),? (\d+ \w+),?/, '$1 $2,');

export default function ApprovalsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [checked, setChecked] = useState(() => new Set());

  const list = useQuery({
    queryKey: ['approvals', 'list', filters, page],
    queryFn: () => fetchApprovals({ ...filters, page }),
    placeholderData: keepPreviousData,
  });
  const employees = useQuery({ queryKey: ['employees', 'all'], queryFn: () => fetchAllEmployees({}) });
  const reviewable = (employees.data ?? []).filter(
    (employee) =>
      employee._id !== user._id && (user.role === 'admin' || employee.managerId === user._id),
  );

  const clearChecked = () => setChecked(new Set());
  const setFilter = (name) => (event) => {
    setFilters((current) => ({ ...current, [name]: event.target.value }));
    setPage(1);
    setOpen(null);
    clearChecked();
  };
  const changePage = (next) => {
    setPage(next);
    clearChecked();
  };

  const rows = list.data?.items ?? [];
  const canBulkApprove = filters.status === 'submitted';
  const selected = rows.filter((row) => checked.has(row._id));
  const allChecked = rows.length > 0 && selected.length === rows.length;
  const toggle = (id) =>
    setChecked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const selectColumn = {
    key: 'select',
    label: (
      <input
        type="checkbox"
        aria-label="Select all days on this page"
        checked={allChecked}
        onChange={() => setChecked(new Set(allChecked ? [] : rows.map((row) => row._id)))}
      />
    ),
    render: (row) => (
      <input
        type="checkbox"
        aria-label={`Select ${row.employee.name}, ${row.workDate}`}
        checked={checked.has(row._id)}
        onChange={() => toggle(row._id)}
      />
    ),
  };

  const columns = [
    ...(canBulkApprove ? [selectColumn] : []),
    {
      key: 'employee',
      label: 'Employee',
      sortValue: (row) => row.employee.name,
      render: (row) => (
        <span className="text-xs font-semibold tracking-[0.08em] whitespace-nowrap text-heading uppercase">
          {row.employee.name}
        </span>
      ),
    },
    {
      key: 'workDate',
      label: 'Date',
      sortValue: (row) => row.workDate,
      render: (row) => <span className="whitespace-nowrap">{formatDate(row.workDate)}</span>,
    },
    {
      key: 'totalMinutes',
      label: 'Total (h)',
      sortValue: (row) => row.totalMinutes,
      render: (row) => <strong className="tabular-nums">{(row.totalMinutes / 60).toFixed(2)}</strong>,
    },
    // The side panel needs the room, so the queue drops this column while it is open.
    ...(open ? [] : [{
      key: 'submittedAt',
      label: 'Submitted',
      render: (row) =>
        filters.status === 'submitted' && row.submittedAt ? (
          <span className="whitespace-nowrap text-ink-muted">{submittedAt(row.submittedAt)}</span>
        ) : (
          <StatusBadge status={row.status} />
        ),
    }]),
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <button
          type="button"
          className="btn"
          onClick={() => setOpen(row)}
          aria-label={`Review ${row.employee.name}, ${row.workDate}`}
        >
          Review
        </button>
      ),
    },
  ];

  return (
    <section>
      <PageHeader
        title="Approvals"
        subtitle={
          user.role === 'admin' ? 'Submitted days from all employees' : 'Submitted days from your direct reports'
        }
      >
        <FormField label="Status">
          <select className="input" value={filters.status} onChange={setFilter('status')}>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="draft">Draft</option>
          </select>
        </FormField>
        <FormField label="Employee" error={employees.error?.message}>
          <select className="input" value={filters.employeeId} onChange={setFilter('employeeId')}>
            <option value="">All employees</option>
            {reviewable.map((employee) => (
              <option key={employee._id} value={employee._id}>{employee.name}</option>
            ))}
          </select>
        </FormField>
        <FormField label="From">
          <input type="date" className="input" value={filters.from} onChange={setFilter('from')} />
        </FormField>
        <FormField label="To">
          <input type="date" className="input" value={filters.to} onChange={setFilter('to')} />
        </FormField>
      </PageHeader>

      <div className={`grid items-start gap-5 ${open ? 'lg:grid-cols-[1.15fr_1fr]' : ''}`}>
        <div className="space-y-3">
          {canBulkApprove && <BulkApproveBar selected={selected} onDone={clearChecked} />}
          <DataTable
            caption="Days for review"
            columns={columns}
            rows={rows}
            rowClass={(row) => (open?._id === row._id ? 'bg-accent-soft' : '')}
            meta={list.data?.meta}
            onPageChange={changePage}
            isLoading={list.isPending}
            error={list.error}
            onRetry={list.refetch}
            emptyMessage="No days match these filters."
          />
        </div>
        {open && <ReviewDrawer key={open._id} item={open} onClose={() => setOpen(null)} />}
      </div>
    </section>
  );
}