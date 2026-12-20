import { ApiError } from '../utils/ApiError.js';

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (roles.includes(req.user?.role)) return next();
    return next(new ApiError(403, 'FORBIDDEN', 'You do not have access to this'));
  };
