import { Router } from 'express';
import * as timesheetController from '../controllers/timesheet.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as schemas from '../validators/timesheet.validator.js';

// Every role, and always the caller's own data: no route takes an employee id.
export const timesheetRoutes = Router();

timesheetRoutes.use(authenticate);

timesheetRoutes.get('/day', validate(schemas.daySchema), asyncHandler(timesheetController.readDay));
timesheetRoutes.get(
  '/week',
  validate(schemas.weekSchema),
  asyncHandler(timesheetController.readWeek),
);
timesheetRoutes.post(
  '/entries',
  validate(schemas.createEntrySchema),
  asyncHandler(timesheetController.createEntry),
);
timesheetRoutes.patch(
  '/entries/:id',
  validate(schemas.updateEntrySchema),
  asyncHandler(timesheetController.updateEntry),
);
timesheetRoutes.delete(
  '/entries/:id',
  validate(schemas.entryIdSchema),
  asyncHandler(timesheetController.deleteEntry),
);
timesheetRoutes.post(
  '/days/:date/submit',
  validate(schemas.dayParamsSchema),
  asyncHandler(timesheetController.submit),
);
timesheetRoutes.post(
  '/days/:date/recall',
  validate(schemas.dayParamsSchema),
  asyncHandler(timesheetController.recall),
);
timesheetRoutes.post(
  '/days/:date/copy-previous',
  validate(schemas.dayParamsSchema),
  asyncHandler(timesheetController.copyPrevious),
);
