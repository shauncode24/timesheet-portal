import * as taskService from '../services/task.service.js';
import { sendSuccess } from '../utils/response.js';

export async function create(req, res) {
  const { params, body } = req.validated;
  const task = await taskService.createTask(req.user, params.projectId, body);
  sendSuccess(res, task, { status: 201 });
}

export async function list(req, res) {
  const { params, query } = req.validated;
  sendSuccess(res, await taskService.listTasks(req.user, params.projectId, query));
}

export async function update(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await taskService.updateTask(req.user, params.id, body));
}
