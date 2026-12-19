import mongoose from 'mongoose';
import { MAX_ENTRY_MINUTES, MIN_ENTRY_MINUTES, isValidEntryMinutes } from '../utils/minutes.js';
import { dateString } from './fields.js';

const { ObjectId } = mongoose.Schema.Types;

const timesheetEntrySchema = new mongoose.Schema(
  {
    employeeId: { type: ObjectId, ref: 'User', required: true },
    workDate: dateString({ required: true }),
    projectId: { type: ObjectId, ref: 'Project', required: true },
    taskId: { type: ObjectId, ref: 'Task', required: true },
    minutes: {
      type: Number,
      required: true,
      min: MIN_ENTRY_MINUTES,
      max: MAX_ENTRY_MINUTES,
      validate: {
        validator: isValidEntryMinutes,
        message: 'Must be a multiple of 15 between 15 and 600',
      },
    },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

// BR-09
timesheetEntrySchema.index(
  { employeeId: 1, workDate: 1, projectId: 1, taskId: 1 },
  { unique: true },
);
timesheetEntrySchema.index({ workDate: 1, employeeId: 1 });
timesheetEntrySchema.index({ projectId: 1, workDate: 1 });

export const TimesheetEntry = mongoose.model('TimesheetEntry', timesheetEntrySchema);
