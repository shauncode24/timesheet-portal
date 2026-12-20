import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticatePendingPassword } from '../middleware/authenticate.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { changePasswordSchema, loginSchema } from '../validators/auth.validator.js';

export const authRoutes = Router();

authRoutes.post('/login', loginLimiter, validate(loginSchema), asyncHandler(authController.login));
authRoutes.get('/me', authenticatePendingPassword, asyncHandler(authController.me));
authRoutes.post(
  '/change-password',
  authenticatePendingPassword,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword),
);
