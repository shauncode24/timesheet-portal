import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/report.validator.js';

export const reportRoutes = Router();

reportRoutes.use(authenticate);

// Own data, so every role.
reportRoutes.get(
  '/me/summary',
  validate(schemas.mySummarySchema),
  asyncHandler(reportController.mySummary),
);
