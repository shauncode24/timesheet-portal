import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { createEmployee, fetchEmployees, updateEmployee } from '../../api/employees.js';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { ErrorState, Loading } from '../../components/PageState.jsx';
import { useToast } from '../../hooks/useToast.js';
import { applyServerErrors } from '../../utils/formErrors.js';
import { passwordRules } from '../../utils/validation.js';

const FIELDS = [
  'employeeCode',
  'name',
  'email',
  'password',
  'role',
  'designation',
  'department',
  'managerId',
  'joinDate',
];

async function fetchManagers() {
  const lists = await Promise.all(
    ['manager', 'admin'].map((role) => fetchEmployees({ role, isActive: true, limit: 100 })),
  );
  return lists.flatMap((list) => list.items);
}

function toFormValues(employee) {
  return Object.fromEntries(
    FIELDS.map((field) => [field, employee?.[field] ?? (field === 'role' ? 'employee' : '')]),
  );
}

function EmployeeForm({ employee, managers, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ defaultValues: toFormValues(employee) });

  const save = useMutation({
    mutationFn: ({ password, managerId, joinDate, ...values }) => {
      const details = { ...values, managerId: managerId || null, joinDate: joinDate || null };
      return employee
        ? updateEmployee(employee._id, details)
        : createEmployee({ ...details, password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      showToast(employee ? 'Employee updated' : 'Employee created', 'success');
      onClose();
    },
    onError: (error) => applyServerErrors(error, setError, FIELDS),
  });

  const text = (name, label, rules, props) => (
    <FormField label={label} error={errors[name]?.message}>
      <input className="input" {...props} {...register(name, rules)} />
    </FormField>
  );

  return (
    <form onSubmit={handleSubmit((values) => save.mutate(values))} noValidate className="space-y-3">
      {text('employeeCode', 'Employee code', {
        required: 'Required',
        pattern: { value: /^\s*[A-Za-z0-9-]{3,20}\s*$/, message: '3 to 20 letters, digits or -' },
      })}
      {text('name', 'Name', {
        required: 'Required',
        minLength: { value: 2, message: 'Must be at least 2 characters' },
        maxLength: { value: 100, message: 'Must be at most 100 characters' },
      })}
      {text('email', 'Email', { required: 'Required' }, { type: 'email' })}
      {!employee &&
        text('password', 'Initial password', passwordRules, {
          type: 'password',
          autoComplete: 'new-password',
        })}
      <FormField label="Role" error={errors.role?.message}>
        <select className="input" {...register('role')}>
          <option value="employee">Employee</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
      </FormField>
      <FormField label="Manager" error={errors.managerId?.message}>
        <select className="input" {...register('managerId')}>
          <option value="">No manager</option>
          {managers
            .filter((manager) => manager._id !== employee?._id)
            .map((manager) => (
              <option key={manager._id} value={manager._id}>
                {manager.name} ({manager.employeeCode})
              </option>
            ))}
        </select>
      </FormField>
      {text('designation', 'Designation', { maxLength: { value: 100, message: 'Too long' } })}
      {text('department', 'Department', { maxLength: { value: 100, message: 'Too long' } })}
      {text('joinDate', 'Join date', undefined, { type: 'date' })}

      {errors.root && (
        <p role="alert" className="text-sm text-danger">
          {errors.root.message}
        </p>
      )}
      <button type="submit" disabled={save.isPending} className="btn btn-primary">
        {save.isPending ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}

export default function EmployeeFormDialog({ employee, onClose }) {
  const managers = useQuery({ queryKey: ['employees', 'managers'], queryFn: fetchManagers });

  return (
    <Modal title={employee ? 'Edit employee' : 'New employee'} onClose={onClose}>
      {managers.isPending && <Loading />}
      {managers.error && <ErrorState error={managers.error} onRetry={managers.refetch} />}
      {managers.data && (
        <EmployeeForm employee={employee} managers={managers.data} onClose={onClose} />
      )}
    </Modal>
  );
}
