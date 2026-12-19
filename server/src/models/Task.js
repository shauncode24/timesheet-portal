import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    // Lowercase copy of name, so uniqueness within a project ignores case.
    nameKey: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

taskSchema.index({ projectId: 1, nameKey: 1 }, { unique: true });

// Runs on create() and save(), not on query updates: rename tasks through save().
taskSchema.pre('validate', function setNameKey() {
  if (this.name) this.nameKey = this.name.trim().toLowerCase();
});

export const Task = mongoose.model('Task', taskSchema);
