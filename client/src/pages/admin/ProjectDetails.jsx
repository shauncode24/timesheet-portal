import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { createProject, updateProject } from '../../api/projects.js';
import FormField from '../../components/FormField.jsx';
import { useToast } from '../../hooks/useToast.js';
import { applyServerErrors } from '../../utils/formErrors.js';
import { PROJECT_STATUS_LABELS } from '../../utils/projectStatus.js';

const FIELDS = ['code', 'name', 'description', 'status', 'startDate', 'endDate'];

// The details form of one project, or an empty one for a new project.
export default function ProjectDetails({ project, onSaved }) {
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
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      showToast(project ? 'Project updated' : 'Project created', 'success');
      onSaved(saved);
    },
    onError: (error) => applyServerErrors(error, setError, FIELDS),
  });

  return (
    <form
      onSubmit={handleSubmit((values) => save.mutate(values))}
      noValidate
      className="card space-y-3"
    >
      <h2 className="eyebrow">{project ? `${project.code} · Details` : 'New project'}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[7rem_1fr_9rem_9.5rem]">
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
        <FormField label="Status" error={errors.status?.message}>
          <select className="input" {...register('status')}>
            {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Start" error={errors.startDate?.message}>
          <input type="date" className="input" {...register('startDate', { required: 'Required' })} />
        </FormField>
      </div>
      <FormField label="Description (optional)" error={errors.description?.message}>
        <textarea
          rows={2}
          className="input"
          {...register('description', { maxLength: { value: 1000, message: 'Too long' } })}
        />
      </FormField>
      <div className="flex flex-wrap items-start gap-3">
        <FormField label="End (optional)" error={errors.endDate?.message} className="w-44">
          <input
            type="date"
            className="input"
            {...register('endDate', {
              validate: (value, values) =>
                !value || value >= values.startDate || 'Must not be before the start date',
            })}
          />
        </FormField>
        <button type="submit" disabled={save.isPending} className="btn btn-primary mt-[1.45rem]">
          {save.isPending ? 'Saving…' : project ? 'Save' : 'Create project'}
        </button>
      </div>
      {errors.root && (
        <p role="alert" className="text-sm text-danger">
          {errors.root.message}
        </p>
      )}
    </form>
  );
}
