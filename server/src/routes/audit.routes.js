import { Router } from 'express';
import * as auditController from '../controllers/audit.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listAuditSchema } from '../validators/audit.validator.js';

export const auditRoutes = Router();

// Read only: there are no routes that change the log.
auditRoutes.get(
  '/',
  authenticate,
  authorize('admin'),
  validate(listAuditSchema),
  asyncHandler(auditController.list),
);
