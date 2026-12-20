import { Router } from 'express';
import * as approvalController from '../controllers/approval.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/approval.validator.js';

export const approvalRoutes = Router();

approvalRoutes.use(authenticate, authorize('manager', 'admin'));

approvalRoutes.get(
  '/',
  validate(schemas.listApprovalsSchema),
  asyncHandler(approvalController.list),
);
approvalRoutes.get(
  '/day',
  validate(schemas.approvalDaySchema),
  asyncHandler(approvalController.readDay),
);
approvalRoutes.post(
  '/approve',
  validate(schemas.approveSchema),
  asyncHandler(approvalController.approve),
);
approvalRoutes.post(
  '/bulk-approve',
  validate(schemas.bulkApproveSchema),
  asyncHandler(approvalController.bulkApprove),
);
approvalRoutes.post(
  '/reject',
  validate(schemas.rejectSchema),
  asyncHandler(approvalController.reject),
);
approvalRoutes.post(
  '/reopen',
  authorize('admin'),
  validate(schemas.reopenSchema),
  asyncHandler(approvalController.reopen),
);
