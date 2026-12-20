import { rateLimit } from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

export const LOGIN_LIMIT = 10;
const WINDOW_MS = 15 * 60 * 1000;

export const loginLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: LOGIN_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new ApiError(429, 'RATE_LIMITED', 'Too many login attempts. Try again later.')),
});
