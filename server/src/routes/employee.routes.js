import { Router } from 'express';
import * as employeeController from '../controllers/employee.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/employee.validator.js';

export const employeeRoutes = Router();
const adminOnly = authorize('admin');

employeeRoutes.use(authenticate);

employeeRoutes.post(
  '/',
  adminOnly,
  validate(schemas.createEmployeeSchema),
  asyncHandler(employeeController.create),
);
employeeRoutes.get(
  '/',
  authorize('admin', 'manager'),
  validate(schemas.listEmployeesSchema),
  asyncHandler(employeeController.list),
);
// Every role: the service limits employees to their own record.
employeeRoutes.get(
  '/:id',
  validate(schemas.employeeIdSchema),
  asyncHandler(employeeController.read),
);
employeeRoutes.patch(
  '/:id',
  adminOnly,
  validate(schemas.updateEmployeeSchema),
  asyncHandler(employeeController.update),
);
employeeRoutes.patch(
  '/:id/status',
  adminOnly,
  validate(schemas.employeeStatusSchema),
  asyncHandler(employeeController.setStatus),
);
employeeRoutes.post(
  '/:id/reset-password',
  adminOnly,
  validate(schemas.employeeIdSchema),
  asyncHandler(employeeController.resetPassword),
);
