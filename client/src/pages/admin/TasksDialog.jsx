import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createTask, fetchTasks, updateTask } from '../../api/projects.js';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import { applyServerErrors } from '../../utils/formErrors.js';

// Adds a task, or renames one when `task` is given.
function TaskForm({ projectId, task, onDone }) {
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

  return (
    <form
      onSubmit={handleSubmit((values) => save.mutate(values))}
      noValidate
      className="flex flex-wrap items-end gap-2"
    >
      <div className="min-w-40 flex-1">
        <FormField
          label={task ? `Rename ${task.name}` : 'New task name'}
          error={errors.name?.message ?? errors.root?.message}
        >
          <input
            className="input"
            {...register('name', {
              required: 'Required',
              minLength: { value: 2, message: 'Must be at least 2 characters' },
              maxLength: { value: 120, message: 'Must be at most 120 characters' },
            })}
          />
        </FormField>
      </div>
      <button type="submit" className="btn btn-primary" disabled={save.isPending}>
        {task ? 'Save' : 'Add'}
      </button>
      {task && (
        <button type="button" className="btn" onClick={onDone}>
          Cancel
        </button>
      )}
    </form>
  );
}

export default function TasksDialog({ project, onClose }) {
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
    <Modal title={`Tasks of ${project.code}`} onClose={onClose}>
      <div className="space-y-3">
        <TaskForm projectId={project._id} />
        {tasks.isPending && <Loading />}
        {tasks.error && <ErrorState error={tasks.error} onRetry={tasks.refetch} />}
        {tasks.data?.length === 0 && <EmptyState>No tasks yet.</EmptyState>}
        <ul className="divide-y divide-line">
          {tasks.data?.map((task) => (
            <li key={task._id} className="py-2">
              {renaming === task._id ? (
                <TaskForm projectId={project._id} task={task} onDone={() => setRenaming(null)} />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className={task.isActive ? '' : 'text-ink-muted line-through'}>
                    {task.name}
                  </span>
                  <span className="flex gap-2">
                    <button type="button" className="btn" onClick={() => setRenaming(task._id)}>
                      Rename
                    </button>
                    <button
                      type="button"
                      className="btn"
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate(task)}
                    >
                      {task.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
