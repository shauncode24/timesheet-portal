import { z } from 'zod';
import { newPassword } from './password.js';

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().min(1, 'Required').max(254),
    password: z.string().min(1, 'Required').max(200),
  }),
};

export const changePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Required').max(200),
    newPassword,
  }),
};
