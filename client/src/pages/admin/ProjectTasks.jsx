import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createTask, fetchTasks, updateTask } from '../../api/projects.js';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import { applyServerErrors } from '../../utils/formErrors.js';

const nameRules = {
  required: 'Required',
  minLength: { value: 2, message: 'Must be at least 2 characters' },
  maxLength: { value: 120, message: 'Must be at most 120 characters' },
};

// Adds a task, or renames one when `task` is given.
function TaskForm({ projectId, task, onDone, className = '' }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { name: task?.name ?? '' } });

  const save = useMutation({
    mutationFn: (values) => (task ? updateTask(task._id, values) : createTask(projectId, values)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      reset({ name: '' });
      onDone?.();
    },
    onError: (error) => applyServerErrors(error, setError, ['name']),
  });
  const label = task ? `Rename ${task.name}` : 'New task name';

  return (
    <form
      onSubmit={handleSubmit((values) => save.mutate(values))}
      noValidate
      className={`flex flex-wrap items-start gap-2 ${className}`}
    >
      <div className="min-w-44 flex-1">
        <input
          className="input"
          aria-label={label}
          placeholder="New task name"
          aria-invalid={errors.name || errors.root ? true : undefined}
          {...register('name', nameRules)}
        />
        {(errors.name || errors.root) && (
          <p role="alert" className="mt-1 text-xs text-danger">
            {errors.name?.message ?? errors.root?.message}
          </p>
        )}
      </div>
      <button type="submit" className="btn" disabled={save.isPending}>
        {task ? 'Save' : 'Add task'}
      </button>
      {task && (
        <button type="button" className="btn" onClick={onDone}>
          Cancel
        </button>
      )}
    </form>
  );
}

export default function ProjectTasks({ project }) {
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(null);
  const tasks = useQuery({
    queryKey: ['tasks', project._id],
    queryFn: () => fetchTasks(project._id),
  });

  const toggle = useMutation({
    mutationFn: (task) => updateTask(task._id, { isActive: !task.isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks', project._id] }),
  });

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <h2 className="eyebrow mt-2.5">Tasks</h2>
        <TaskForm projectId={project._id} className="w-full max-w-sm" />
      </div>
      {tasks.isPending && <Loading />}
      {tasks.error && <ErrorState error={tasks.error} onRetry={tasks.refetch} />}
      {tasks.data?.length === 0 && <EmptyState>No tasks yet.</EmptyState>}
      {tasks.data?.length > 0 && (
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Tasks of {project.code}</caption>
          <thead className="border-b border-line">
            <tr>
              <th scope="col">Task</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.data.map((task) => (
              <tr key={task._id} className="border-b border-line/70 last:border-b-0">
                {renaming === task._id ? (
                  <td colSpan={3}>
                    <TaskForm projectId={project._id} task={task} onDone={() => setRenaming(null)} />
                  </td>
                ) : (
                  <>
                    <td>{task.name}</td>
                    <td>
                      <span className={`badge ${task.isActive ? 'badge-active' : 'badge-inactive'}`}>
                        {task.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="btn"
                          onClick={() => setRenaming(task._id)}
                          aria-label={`Edit ${task.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn"
                          disabled={toggle.isPending}
                          onClick={() => toggle.mutate(task)}
                          aria-label={`${task.isActive ? 'Deactivate' : 'Reactivate'} ${task.name}`}
                        >
                          {task.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 text-sm text-ink-muted">
        Inactive tasks are hidden from the entry form but stay in history and reports.
      </p>
    </div>
  );
}
