import mongoose from 'mongoose';
import { MAX_DAY_MINUTES } from '../utils/minutes.js';
import { DAY_STATUS } from '../utils/stateMachine.js';
import { dateString, integerValidator } from './fields.js';

const { ObjectId } = mongoose.Schema.Types;

const dayTimesheetSchema = new mongoose.Schema(
  {
    employeeId: { type: ObjectId, ref: 'User', required: true },
    workDate: dateString({ required: true }),
    // Atomic counter for the daily cap (spec section 7): changed only by conditional $inc.
    totalMinutes: {
      type: Number,
      default: 0,
      min: 0,
      max: MAX_DAY_MINUTES,
      validate: integerValidator,
    },
    status: { type: String, enum: Object.values(DAY_STATUS), default: DAY_STATUS.DRAFT },
    submittedAt: Date,
    reviewedBy: { type: ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewComment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

dayTimesheetSchema.index({ employeeId: 1, workDate: 1 }, { unique: true });
dayTimesheetSchema.index({ status: 1, workDate: 1 });

export const DayTimesheet = mongoose.model('DayTimesheet', dayTimesheetSchema);
