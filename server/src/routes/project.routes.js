import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import * as taskController from '../controllers/task.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/project.validator.js';

export const projectRoutes = Router();
const adminOnly = authorize('admin');

projectRoutes.use(authenticate);

projectRoutes.post(
  '/',
  adminOnly,
  validate(schemas.createProjectSchema),
  asyncHandler(projectController.create),
);
projectRoutes.get('/', validate(schemas.listProjectsSchema), asyncHandler(projectController.list));
projectRoutes.get('/:id', validate(schemas.projectIdSchema), asyncHandler(projectController.read));
projectRoutes.patch(
  '/:id',
  adminOnly,
  validate(schemas.updateProjectSchema),
  asyncHandler(projectController.update),
);
projectRoutes.put(
  '/:id/members',
  adminOnly,
  validate(schemas.setMembersSchema),
  asyncHandler(projectController.setMembers),
);
projectRoutes.post(
  '/:projectId/tasks',
  adminOnly,
  validate(schemas.createTaskSchema),
  asyncHandler(taskController.create),
);
projectRoutes.get(
  '/:projectId/tasks',
  validate(schemas.listTasksSchema),
  asyncHandler(taskController.list),
);
