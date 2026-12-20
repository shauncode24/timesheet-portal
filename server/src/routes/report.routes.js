import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/report.validator.js';

export const reportRoutes = Router();

const reviewers = authorize('manager', 'admin');

reportRoutes.use(authenticate);

// Own data, so every role.
reportRoutes.get(
  '/me/summary',
  validate(schemas.mySummarySchema),
  asyncHandler(reportController.mySummary),
);

// Reports on everyone (D4).
reportRoutes.get(
  '/monthly',
  reviewers,
  validate(schemas.monthlySchema),
  asyncHandler(reportController.monthly),
);
reportRoutes.get(
  '/employees',
  reviewers,
  validate(schemas.totalsSchema),
  asyncHandler(reportController.employeeTotals),
);
reportRoutes.get(
  '/projects',
  reviewers,
  validate(schemas.totalsSchema),
  asyncHandler(reportController.projectTotals),
);
reportRoutes.get(
  '/compliance',
  reviewers,
  validate(schemas.complianceSchema),
  asyncHandler(reportController.compliance),
);
