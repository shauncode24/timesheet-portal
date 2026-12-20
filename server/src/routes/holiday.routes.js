import { Router } from 'express';
import * as holidayController from '../controllers/holiday.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/holiday.validator.js';

export const holidayRoutes = Router();
const adminOnly = authorize('admin');

holidayRoutes.use(authenticate);

holidayRoutes.post(
  '/',
  adminOnly,
  validate(schemas.createHolidaySchema),
  asyncHandler(holidayController.create),
);
holidayRoutes.get('/', validate(schemas.listHolidaysSchema), asyncHandler(holidayController.list));
holidayRoutes.delete(
  '/:id',
  adminOnly,
  validate(schemas.holidayIdSchema),
  asyncHandler(holidayController.remove),
);
