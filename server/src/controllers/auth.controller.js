import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';

export async function login(req, res) {
  const { email, password } = req.validated.body;
  sendSuccess(res, await authService.login(email, password));
}

export function me(req, res) {
  sendSuccess(res, req.user.toJSON());
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validated.body;
  sendSuccess(res, await authService.changePassword(req.user._id, currentPassword, newPassword));
}
