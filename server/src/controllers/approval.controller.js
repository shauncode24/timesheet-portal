import * as approvalService from '../services/approval.service.js';
import { sendSuccess } from '../utils/response.js';

export async function list(req, res) {
  const { items, meta } = await approvalService.listDays(req.user, req.validated.query);
  sendSuccess(res, items, { meta });
}

export async function readDay(req, res) {
  const { employeeId, date } = req.validated.query;
  sendSuccess(res, await approvalService.getReviewDay(req.user, employeeId, date));
}

export async function approve(req, res) {
  sendSuccess(res, await approvalService.approveDay(req.user, req.validated.body));
}

export async function reject(req, res) {
  sendSuccess(res, await approvalService.rejectDay(req.user, req.validated.body));
}

export async function reopen(req, res) {
  sendSuccess(res, await approvalService.reopenDay(req.user, req.validated.body));
}

export async function bulkApprove(req, res) {
  sendSuccess(res, await approvalService.bulkApprove(req.user, req.validated.body.items));
}
