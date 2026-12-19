import mongoose from 'mongoose';
import { dateString } from './fields.js';

const holidaySchema = new mongoose.Schema(
  {
    date: dateString({ required: true, unique: true }),
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  },
  { timestamps: true },
);

export const Holiday = mongoose.model('Holiday', holidaySchema);
