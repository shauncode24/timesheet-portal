import { getDashboard } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/response.js';

export async function read(req, res) {
  sendSuccess(res, await getDashboard(req.user));
}
