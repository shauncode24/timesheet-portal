import * as employeeService from '../services/employee.service.js';
import { sendSuccess } from '../utils/response.js';

export async function create(req, res) {
  const employee = await employeeService.createEmployee(req.user, req.validated.body);
  sendSuccess(res, employee, { status: 201 });
}

export async function list(req, res) {
  const { items, meta } = await employeeService.listEmployees(req.validated.query);
  sendSuccess(res, items, { meta });
}

export async function read(req, res) {
  sendSuccess(res, await employeeService.getEmployee(req.user, req.validated.params.id));
}

export async function update(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await employeeService.updateEmployee(req.user, params.id, body));
}

export async function setStatus(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await employeeService.setEmployeeStatus(req.user, params.id, body.isActive));
}

export async function resetPassword(req, res) {
  sendSuccess(res, await employeeService.resetPassword(req.user, req.validated.params.id));
}
