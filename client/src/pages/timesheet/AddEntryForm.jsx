import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useEffect } from 'react';
import { fetchProjects, fetchTasks } from '../../api/projects.js';
import { createEntry } from '../../api/timesheets.js';
import FormField from '../../components/FormField.jsx';
import HoursInput from '../../components/HoursInput.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import { applyServerErrors } from '../../utils/formErrors.js';
import { HOURS_MESSAGE, parseHours } from '../../utils/hours.js';

const FIELDS = ['projectId', 'taskId', 'hours', 'note'];
const EMPTY = { projectId: '', taskId: '', hours: '', note: '' };

// Which field each error without field details belongs to.
const FIELD_OF_CODE = {
  DUPLICATE_ENTRY: 'taskId',
  DAILY_CAP_EXCEEDED: 'hours',
  PROJECT_NOT_ASSIGNED: 'projectId',
  DATE_OUTSIDE_PROJECT: 'projectId',
};

function showError(error, setError) {
  const field = FIELD_OF_CODE[error.code];
  const details = field
    ? [{ field, message: error.message }]
    : error.details?.map((detail) => ({
        ...detail,
        field: detail.field === 'minutes' ? 'hours' : detail.field,
      }));
  applyServerErrors({ message: error.message, details }, setError, FIELDS);
}

export default function AddEntryForm({ date, hours, onHoursChange, isOverCap, onDirtyChange }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm({ defaultValues: { ...EMPTY, hours } });
  const projectId = useWatch({ control, name: 'projectId' });

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const projects = useQuery({
    queryKey: ['projects', 'loggable'],
    queryFn: () => fetchProjects({ mine: true, status: 'active', limit: 100 }),
  });
  const tasks = useQuery({
    queryKey: ['tasks', projectId, 'active'],
    queryFn: () => fetchTasks(projectId, { isActive: true }),
    enabled: Boolean(projectId),
  });

  const add = useMutation({
    mutationFn: (values) =>
      createEntry({
        workDate: date,
        projectId: values.projectId,
        taskId: values.taskId,
        minutes: parseHours(values.hours),
        note: values.note,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      reset(EMPTY);
      onHoursChange('');
    },
    onError: (error) => showError(error, setError),
  });

  if (projects.isPending) return <Loading label="Loading your projects…" />;
  if (projects.error) return <ErrorState error={projects.error} onRetry={projects.refetch} />;
  if (projects.data.items.length === 0) {
    return <EmptyState>You are not a member of any active project yet.</EmptyState>;
  }

  return (
    <form
      onSubmit={handleSubmit((values) => add.mutate(values))}
      noValidate
      className="mt-2 grid items-start gap-3 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_6.5rem_1.6fr_auto]"
    >
      <h3 className="sr-only">Add entry</h3>
      <FormField label="Project" error={errors.projectId?.message}>
        <select
          className="input"
          {...register('projectId', {
            required: 'Choose a project',
            onChange: () => setValue('taskId', ''),
          })}
        >
          <option value="">Choose a project</option>
          {projects.data.items.map((project) => (
            <option key={project._id} value={project._id}>
              {project.code} · {project.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Task" error={errors.taskId?.message ?? tasks.error?.message}>
        <select
          className="input"
          disabled={!projectId || tasks.isPending}
          {...register('taskId', { required: 'Choose a task' })}
        >
          <option value="">
            {tasks.data?.length === 0 ? 'This project has no active tasks' : 'Choose a task'}
          </option>
          {tasks.data?.map((task) => (
            <option key={task._id} value={task._id}>
              {task.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Hours" error={errors.hours?.message}>
        <HoursInput
          {...register('hours', {
            validate: (value) => parseHours(value) !== null || HOURS_MESSAGE,
            onChange: (event) => onHoursChange(event.target.value),
          })}
        />
      </FormField>
      <FormField label="Note (optional)" error={errors.note?.message}>
        <input
          className="input"
          {...register('note', { maxLength: { value: 500, message: 'At most 500 characters' } })}
        />
      </FormField>
      {errors.root && (
        <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-5">
          {errors.root.message}
        </p>
      )}
      <div className="sm:col-span-2 lg:col-span-1 lg:mt-[1.45rem]">
        <button type="submit" className="btn btn-primary" disabled={isOverCap || add.isPending}>
          {add.isPending ? 'Adding…' : 'Add entry'}
        </button>
      </div>
    </form>
  );
}
