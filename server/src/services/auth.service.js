import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/token.js';
import { recordAudit } from './audit.service.js';

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const dummyHash = hashPassword('no-such-user-password-1');

const invalidCredentials = () =>
  new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');

export async function login(email, password) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await verifyPassword(password, user?.passwordHash ?? (await dummyHash));

  if (!user || !matches || !user.isActive) {
    await recordAudit({
      action: 'login_failed',
      entityType: 'User',
      entityId: user?._id,
      subjectEmployeeId: user?._id,
    });
    throw invalidCredentials();
  }

  user.lastLoginAt = new Date();
  await user.save();
  return { token: signToken(user._id), user: user.toJSON() };
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');

  // A 400, not a 401: the session is still valid and the client must not log out.
  const fieldError = (field, message) =>
    new ApiError(400, 'VALIDATION_ERROR', 'Invalid input', [{ field, message }]);

  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw fieldError('currentPassword', 'Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw fieldError('newPassword', 'Must differ from the current password');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();
  return user.toJSON();
}
