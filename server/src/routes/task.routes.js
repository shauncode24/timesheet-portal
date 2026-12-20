import { Router } from 'express';
import * as taskController from '../controllers/task.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { updateTaskSchema } from '../validators/project.validator.js';

export const taskRoutes = Router();

taskRoutes.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateTaskSchema),
  asyncHandler(taskController.update),
);
