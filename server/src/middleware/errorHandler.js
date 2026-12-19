import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

const DUPLICATE_KEY = 11000;
const JWT_ERRORS = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'];

const toDetail = (field, message) => ({ field, message });

function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => toDetail(issue.path.join('.'), issue.message));
    return new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', details);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => toDetail(e.path, e.message));
    return new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    const details = [toDetail(err.path, 'Invalid value')];
    return new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', details);
  }

  if (err.code === DUPLICATE_KEY) {
    const details = Object.keys(err.keyPattern ?? {}).map((f) => toDetail(f, 'Already exists'));
    return new ApiError(409, 'DUPLICATE_KEY', 'A record with this value already exists', details);
  }

  if (JWT_ERRORS.includes(err.name)) {
    return new ApiError(401, 'UNAUTHENTICATED', 'Invalid or expired token');
  }

  // Body parser failures (malformed JSON, payload too large) carry a type and a 4xx status.
  if (err.type && err.status >= 400 && err.status < 500) {
    return new ApiError(err.status, 'VALIDATION_ERROR', 'Invalid request body');
  }

  return null;
}

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Resource not found'));
}

// Express identifies error middleware by its four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const apiError = toApiError(err);

  if (!apiError) {
    console.error(`${req.method} ${req.path} failed:`, err);
  }

  const { status, code, message, details } =
    apiError ?? new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong');

  return res.status(status).json({
    success: false,
    error: { code, message, ...(details?.length && { details }) },
  });
}
