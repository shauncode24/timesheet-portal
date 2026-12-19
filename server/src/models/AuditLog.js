import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;

export const AUDIT_ACTIONS = Object.freeze([
  'login_failed',
  'employee.created',
  'employee.updated',
  'employee.status_changed',
  'employee.password_reset',
  'project.created',
  'project.updated',
  'project.members_changed',
  'task.created',
  'task.updated',
  'holiday.created',
  'holiday.deleted',
  'entry.created',
  'entry.updated',
  'entry.deleted',
  'day.submitted',
  'day.recalled',
  'day.approved',
  'day.rejected',
  'day.reopened',
]);

const auditLogSchema = new mongoose.Schema(
  {
    // Not required: a failed login has no authenticated actor.
    actorId: { type: ObjectId, ref: 'User' },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    entityType: { type: String, required: true },
    entityId: ObjectId,
    subjectEmployeeId: { type: ObjectId, ref: 'User' },
    before: Mixed,
    after: Mixed,
    reason: { type: String, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });

function rejectChange() {
  throw new Error('Audit log records cannot be updated or deleted');
}

auditLogSchema.pre(
  [
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'replaceOne',
    'findOneAndReplace',
    'deleteOne',
    'deleteMany',
    'findOneAndDelete',
  ],
  { query: true, document: false },
  rejectChange,
);
auditLogSchema.pre(['updateOne', 'deleteOne'], { query: false, document: true }, rejectChange);
auditLogSchema.pre('bulkWrite', rejectChange);
auditLogSchema.pre('save', function rejectResave() {
  if (!this.isNew) rejectChange();
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
