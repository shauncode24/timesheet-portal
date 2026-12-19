import mongoose from 'mongoose';
import { dateString } from './fields.js';

export const PROJECT_STATUSES = Object.freeze(['active', 'on_hold', 'completed', 'archived']);

const projectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 12,
    },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: PROJECT_STATUSES, default: 'active', index: true },
    startDate: dateString({ required: true }),
    endDate: dateString(),
    memberIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

projectSchema.index({ memberIds: 1 });

projectSchema.pre('validate', function checkDateOrder() {
  if (this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'Must not be before startDate');
  }
});

export const Project = mongoose.model('Project', projectSchema);
