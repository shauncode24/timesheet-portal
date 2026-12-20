import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { createProject, updateProject } from '../../api/projects.js';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../hooks/useToast.js';
import { applyServerErrors } from '../../utils/formErrors.js';
import { PROJECT_STATUS_LABELS } from '../../utils/projectStatus.js';

const FIELDS = ['code', 'name', 'description', 'status', 'startDate', 'endDate'];

export default function ProjectFormDialog({ project, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: Object.fromEntries(
      FIELDS.map((field) => [field, project?.[field] ?? (field === 'status' ? 'active' : '')]),
    ),
  });

  const save = useMutation({
    mutationFn: ({ endDate, ...values }) => {
      const details = { ...values, endDate: endDate || null };
      return project ? updateProject(project._id, details) : createProject(details);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      showToast(project ? 'Project updated' : 'Project created', 'success');
      onClose();
    },
    onError: (error) => applyServerErrors(error, setError, FIELDS),
  });

  return (
    <Modal title={project ? 'Edit project' : 'New project'} onClose={onClose}>
      <form
        onSubmit={handleSubmit((values) => save.mutate(values))}
        noValidate
        className="space-y-3"
      >
        <FormField label="Code" error={errors.code?.message}>
          <input
            className="input"
            {...register('code', {
              required: 'Required',
              minLength: { value: 2, message: 'Must be at least 2 characters' },
              maxLength: { value: 12, message: 'Must be at most 12 characters' },
            })}
          />
        </FormField>
        <FormField label="Name" error={errors.name?.message}>
          <input
            className="input"
            {...register('name', {
              required: 'Required',
              minLength: { value: 2, message: 'Must be at least 2 characters' },
              maxLength: { value: 120, message: 'Must be at most 120 characters' },
            })}
          />
        </FormField>
        <FormField label="Description" error={errors.description?.message}>
          <textarea
            rows={3}
            className="input"
            {...register('description', { maxLength: { value: 1000, message: 'Too long' } })}
          />
        </FormField>
        <FormField label="Status" error={errors.status?.message}>
          <select className="input" {...register('status')}>
            {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Start date" error={errors.startDate?.message}>
          <input type="date" className="input" {...register('startDate', { required: 'Required' })} />
        </FormField>
        <FormField label="End date (optional)" error={errors.endDate?.message}>
          <input
            type="date"
            className="input"
            {...register('endDate', {
              validate: (value, values) =>
                !value || value >= values.startDate || 'Must not be before the start date',
            })}
          />
        </FormField>
        {errors.root && (
          <p role="alert" className="text-sm text-danger">
            {errors.root.message}
          </p>
        )}
        <button type="submit" disabled={save.isPending} className="btn btn-primary">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Modal>
  );
}
