import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchEmployees, resetEmployeePassword, setEmployeeStatus } from '../../api/employees.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useToast } from '../../hooks/useToast.js';
import EmployeeFormDialog from './EmployeeFormDialog.jsx';

const NO_FILTERS = { search: '', role: '', department: '', isActive: '' };

export default function EmployeesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // { employee } when the form is open
  const [confirming, setConfirming] = useState(null); // { type, employee }
  const [temporary, setTemporary] = useState(null); // { name, password }

  const query = useDebouncedValue(filters);
  const list = useQuery({
    queryKey: ['employees', 'list', query, page],
    queryFn: () => fetchEmployees({ ...query, page }),
    placeholderData: keepPreviousData,
  });

  const setFilter = (name) => (event) => {
    setFilters((current) => ({ ...current, [name]: event.target.value }));
    setPage(1);
  };

  const status = useMutation({
    mutationFn: (employee) => setEmployeeStatus(employee._id, !employee.isActive),
    onSuccess: (employee) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      showToast(`${employee.name} ${employee.isActive ? 'reactivated' : 'deactivated'}`, 'success');
    },
    onSettled: () => setConfirming(null),
  });

  const reset = useMutation({
    mutationFn: (employee) => resetEmployeePassword(employee._id),
    onSuccess: ({ temporaryPassword }, employee) =>
      setTemporary({ name: employee.name, password: temporaryPassword }),
    onSettled: () => setConfirming(null),
  });

  const columns = [
    { key: 'employeeCode', label: 'Code', sortValue: (row) => row.employeeCode },
    { key: 'name', label: 'Name', sortValue: (row) => row.name },
    { key: 'email', label: 'Email', sortValue: (row) => row.email },
    { key: 'role', label: 'Role', sortValue: (row) => row.role },
    { key: 'department', label: 'Department', sortValue: (row) => row.department },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => (
        <span className={row.isActive ? 'text-success' : 'text-danger'}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <span className="flex gap-2">
          <button type="button" className="btn" onClick={() => setEditing({ employee: row })}>
            Edit
          </button>
          <button
            type="button"
            className="btn whitespace-nowrap"
            onClick={() => setConfirming({ type: 'reset', employee: row })}
          >
            Reset password
          </button>
          {row._id !== user._id && (
            <button
              type="button"
              className={`btn ${row.isActive ? 'btn-danger' : ''}`}
              onClick={() => setConfirming({ type: 'status', employee: row })}
            >
              {row.isActive ? 'Deactivate' : 'Reactivate'}
            </button>
          )}
        </span>
      ),
    },
  ];

  const target = confirming?.employee;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Employees</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          New employee
        </button>
      </div>

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FormField label="Search">
          <input
            type="search"
            className="input"
            placeholder="Name, email or code"
            value={filters.search}
            onChange={setFilter('search')}
          />
        </FormField>
        <FormField label="Role">
          <select className="input" value={filters.role} onChange={setFilter('role')}>
            <option value="">All roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </FormField>
        <FormField label="Department">
          <input className="input" value={filters.department} onChange={setFilter('department')} />
        </FormField>
        <FormField label="Status">
          <select className="input" value={filters.isActive} onChange={setFilter('isActive')}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </FormField>
      </div>

      <DataTable
        caption="Employees"
        columns={columns}
        rows={list.data?.items ?? []}
        meta={list.data?.meta}
        onPageChange={setPage}
        isLoading={list.isPending}
        error={list.error}
        onRetry={list.refetch}
        emptyMessage="No employees match these filters."
      />

      {editing && (
        <EmployeeFormDialog employee={editing.employee} onClose={() => setEditing(null)} />
      )}

      {confirming?.type === 'status' && (
        <ConfirmDialog
          title={target.isActive ? 'Deactivate employee' : 'Reactivate employee'}
          message={
            target.isActive
              ? `${target.name} will no longer be able to log in. Their records are kept.`
              : `${target.name} will be able to log in again.`
          }
          confirmLabel={target.isActive ? 'Deactivate' : 'Reactivate'}
          isDanger={target.isActive}
          isBusy={status.isPending}
          onConfirm={() => status.mutate(target)}
          onCancel={() => setConfirming(null)}
        />
      )}

      {confirming?.type === 'reset' && (
        <ConfirmDialog
          title="Reset password"
          message={`${target.name}'s current password will stop working.`}
          confirmLabel="Reset password"
          isBusy={reset.isPending}
          onConfirm={() => reset.mutate(target)}
          onCancel={() => setConfirming(null)}
        />
      )}

      {temporary && (
        <Modal title="Temporary password" onClose={() => setTemporary(null)}>
          <p className="mb-2 text-sm">
            Give this to {temporary.name}. It is shown only once and must be changed at next login.
          </p>
          <p className="rounded-md bg-surface-muted p-3 font-mono break-all select-all">
            {temporary.password}
          </p>
        </Modal>
      )}
    </section>
  );
}
