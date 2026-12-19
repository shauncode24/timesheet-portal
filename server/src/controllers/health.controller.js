import { getHealth } from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

export function readHealth(req, res) {
  sendSuccess(res, getHealth());
}
