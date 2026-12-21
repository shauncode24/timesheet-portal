import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  fetchAllEmployees,
  fetchEmployees,
  resetEmployeePassword,
  setEmployeeStatus,
} from '../../api/employees.js';
import PageHeader from '../../components/PageHeader.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { useToast } from '../../hooks/useToast.js';
import EmployeePanel from './EmployeePanel.jsx';

const ROLE_LABELS = { employee: 'Employee', manager: 'Manager', admin: 'Admin' };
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
      setEditing((current) => (current?.employee?._id === employee._id ? { employee } : current));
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

  const allEmployees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });
  const nameOf = new Map((allEmployees.data ?? []).map((employee) => [employee._id, employee.name]));
  const departments = [
    ...new Set((allEmployees.data ?? []).map((employee) => employee.department).filter(Boolean)),
  ].sort();

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      sortValue: (row) => row.name,
      render: (row) => (
        <>
          <strong className="block">{row.name}</strong>
          <span className="text-ink-muted">{row.employeeCode}</span>
        </>
      ),
    },
    { key: 'role', label: 'Role', sortValue: (row) => row.role, render: (row) => ROLE_LABELS[row.role] },
    { key: 'department', label: 'Department', sortValue: (row) => row.department },
    {
      key: 'manager',
      label: 'Manager',
      render: (row) => (row.managerId ? (nameOf.get(row.managerId) ?? '—') : '—'),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => (
        <span className={`badge ${row.isActive ? 'badge-active' : 'badge-inactive'}`}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <button
          type="button"
          className="btn"
          onClick={() => setEditing({ employee: row })}
          aria-label={`Edit ${row.name}`}
        >
          Edit
        </button>
      ),
    },
  ];

  const target = confirming?.employee;

  const editingEmployee = editing?.employee;
  const showAside = editing || temporary;

  return (
    <section className="space-y-5">
      <PageHeader title="Employees" subtitle="Create, edit and deactivate accounts">
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          New employee
        </button>
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3">
        <FormField label="Search" className="w-64">
          <input
            type="search"
            className="input"
            placeholder="Name, email or code"
            value={filters.search}
            onChange={setFilter('search')}
          />
        </FormField>
        <FormField label="Role" className="w-40">
          <select className="input" value={filters.role} onChange={setFilter('role')}>
            <option value="">All roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </FormField>
        <FormField label="Department" className="w-44">
          <select className="input" value={filters.department} onChange={setFilter('department')}>
            <option value="">All</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Status" className="w-36">
          <select className="input" value={filters.isActive} onChange={setFilter('isActive')}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </FormField>
      </div>

      <div className={`grid items-start gap-5 ${showAside ? 'lg:grid-cols-[1.4fr_1fr]' : ''}`}>
        <DataTable
          caption="Employees"
          columns={columns}
          rows={list.data?.items ?? []}
          rowClass={(row) => (editingEmployee?._id === row._id ? 'bg-accent-soft' : '')}
          meta={list.data?.meta}
          onPageChange={setPage}
          isLoading={list.isPending}
          error={list.error}
          onRetry={list.refetch}
          emptyMessage="No employees match these filters."
        />

        {showAside && (
          <div className="space-y-4">
            {editing && (
              <EmployeePanel
                key={editingEmployee?._id ?? 'new'}
                employee={editingEmployee}
                onClose={() => setEditing(null)}
                extra={
                  editingEmployee && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setConfirming({ type: 'reset', employee: editingEmployee })}
                      >
                        Reset password
                      </button>
                      {editingEmployee._id !== user._id && (
                        <button
                          type="button"
                          className={`btn ${editingEmployee.isActive ? 'btn-danger' : ''}`}
                          onClick={() => setConfirming({ type: 'status', employee: editingEmployee })}
                        >
                          {editingEmployee.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      )}
                    </div>
                  )
                }
              />
            )}
            {temporary && (
              <div className="card bg-sidebar" role="status">
                <p className="font-semibold">Temporary password</p>
                <p className="text-sm text-ink-muted">
                  For {temporary.name}. Shown once after a reset. Copy it now.
                </p>
                <p className="my-2 font-mono break-all select-all">{temporary.password}</p>
                <button type="button" className="text-sm text-ink-muted underline" onClick={() => setTemporary(null)}>
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}
      </div>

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

    </section>
  );
}
