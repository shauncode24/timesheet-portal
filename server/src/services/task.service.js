import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from './audit.service.js';
import { findAccessibleProject } from './project.service.js';

const DUPLICATE_KEY = 11000;

const snapshot = (task) => ({
  name: task.name,
  description: task.description ?? null,
  isActive: task.isActive,
});

const audit = (actor, action, task, extra) =>
  recordAudit({ actorId: actor._id, action, entityType: 'Task', entityId: task._id, ...extra });

// Reports the clash against "name", the field the user typed, not the internal nameKey.
async function saveTask(task) {
  try {
    await task.save();
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    throw new ApiError(409, 'DUPLICATE_KEY', 'This project already has a task with this name', [
      { field: 'name', message: 'Already exists' },
    ]);
  }
}

export async function createTask(actor, projectId, details) {
  const project = await findAccessibleProject(actor, projectId);
  const task = new Task({ ...details, projectId: project._id });
  await saveTask(task);
  await audit(actor, 'task.created', task, { after: snapshot(task) });
  return task.toJSON();
}

export async function listTasks(actor, projectId, { isActive }) {
  await findAccessibleProject(actor, projectId);
  const filter = { projectId, ...(isActive !== undefined && { isActive }) };
  return Task.find(filter).sort({ nameKey: 1 });
}

export async function updateTask(actor, id, changes) {
  const task = await Task.findById(id);
  if (!task) throw new ApiError(404, 'NOT_FOUND', 'Task not found');

  const before = snapshot(task);
  task.set(changes);
  await saveTask(task);
  await audit(actor, 'task.updated', task, { before, after: snapshot(task) });
  return task.toJSON();
}
