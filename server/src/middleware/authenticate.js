import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/token.js';

const unauthenticated = () => new ApiError(401, 'UNAUTHENTICATED', 'Please log in again');

// The user is reloaded on every request, so deactivation and role changes apply at once (FR-A6).
const createAuthenticate = ({ allowPasswordChangePending }) =>
  asyncHandler(async (req, res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthenticated();

    const { sub } = verifyToken(token);
    const user = await User.findById(sub);
    if (!user?.isActive) throw unauthenticated();

    if (user.mustChangePassword && !allowPasswordChangePending) {
      throw new ApiError(401, 'PASSWORD_CHANGE_REQUIRED', 'Change your password to continue');
    }

    req.user = user;
    next();
  });

export const authenticate = createAuthenticate({ allowPasswordChangePending: false });

// FR-A4: only "me" and "change password" use this one.
export const authenticatePendingPassword = createAuthenticate({ allowPasswordChangePending: true });
