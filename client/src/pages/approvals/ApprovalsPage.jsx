import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchApprovals } from '../../api/approvals.js';
import { fetchAllEmployees } from '../../api/employees.js';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { formatDate } from '../../utils/dates.js';
import { toHours } from '../../utils/hours.js';
import BulkApproveBar from './BulkApproveBar.jsx';
import ReviewDrawer from './ReviewDrawer.jsx';

const DEFAULT_FILTERS = { status: 'submitted', employeeId: '', from: '', to: '' };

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
  const employees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });
  // Only people whose days this user may review.
  const reviewable = (employees.data ?? []).filter(
    (employee) =>
      employee._id !== user._id && (user.role === 'admin' || employee.managerId === user._id),
  );

  const clearChecked = () => setChecked(new Set());

  // A selection only ever covers rows that are on screen.
  const setFilter = (name) => (event) => {
    setFilters((current) => ({ ...current, [name]: event.target.value }));
    setPage(1);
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
      render: (row) => `${row.employee.name} (${row.employee.employeeCode})`,
    },
    {
      key: 'workDate',
      label: 'Date',
      sortValue: (row) => row.workDate,
      render: (row) => formatDate(row.workDate),
    },
    {
      key: 'totalMinutes',
      label: 'Hours',
      sortValue: (row) => row.totalMinutes,
      render: (row) => toHours(row.totalMinutes),
    },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      label: 'Actions',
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
    <section className="space-y-4">
      <h1 className="text-lg font-semibold">Approvals</h1>

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            <option value="">All</option>
            {reviewable.map((employee) => (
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

      {canBulkApprove && <BulkApproveBar selected={selected} onDone={clearChecked} />}

      <DataTable
        caption="Days for review"
        columns={columns}
        rows={rows}
        meta={list.data?.meta}
        onPageChange={changePage}
        isLoading={list.isPending}
        error={list.error}
        onRetry={list.refetch}
        emptyMessage="No days match these filters."
      />

      {open && <ReviewDrawer item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
