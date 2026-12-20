import * as projectService from '../services/project.service.js';
import { sendSuccess } from '../utils/response.js';

export async function create(req, res) {
  const project = await projectService.createProject(req.user, req.validated.body);
  sendSuccess(res, project, { status: 201 });
}

export async function list(req, res) {
  const { items, meta } = await projectService.listProjects(req.user, req.validated.query);
  sendSuccess(res, items, { meta });
}

export async function read(req, res) {
  sendSuccess(res, await projectService.getProject(req.user, req.validated.params.id));
}

export async function update(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await projectService.updateProject(req.user, params.id, body));
}

export async function setMembers(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await projectService.setMembers(req.user, params.id, body.employeeIds));
}
