import { copyPreviousDay } from '../services/copyDay.service.js';
import * as timesheetService from '../services/timesheet.service.js';
import { sendSuccess } from '../utils/response.js';

export async function readDay(req, res) {
  sendSuccess(res, await timesheetService.getDay(req.user._id, req.validated.query.date));
}

export async function readWeek(req, res) {
  sendSuccess(res, await timesheetService.getWeek(req.user._id, req.validated.query.start));
}

export async function createEntry(req, res) {
  const entry = await timesheetService.createEntry(req.user, req.validated.body);
  sendSuccess(res, entry, { status: 201 });
}

export async function updateEntry(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await timesheetService.updateEntry(req.user, params.id, body));
}

export async function deleteEntry(req, res) {
  sendSuccess(res, await timesheetService.deleteEntry(req.user, req.validated.params.id));
}

export async function submit(req, res) {
  sendSuccess(res, await timesheetService.submitDay(req.user, req.validated.params.date));
}

export async function recall(req, res) {
  sendSuccess(res, await timesheetService.recallDay(req.user, req.validated.params.date));
}

export async function copyPrevious(req, res) {
  sendSuccess(res, await copyPreviousDay(req.user, req.validated.params.date));
}
