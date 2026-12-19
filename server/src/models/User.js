import mongoose from 'mongoose';
import { dateString } from './fields.js';

export const ROLES = Object.freeze(['employee', 'manager', 'admin']);

const userSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^[A-Z0-9-]{3,20}$/,
    },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    // Lowercasing before the unique index makes email unique case-insensitively (BR-18).
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'employee' },
    designation: { type: String, trim: true, maxlength: 100 },
    department: { type: String, trim: true, maxlength: 100 },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    joinDate: dateString(),
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index({ role: 1, isActive: 1 });

export const User = mongoose.model('User', userSchema);
