import * as holidayService from '../services/holiday.service.js';
import { sendSuccess } from '../utils/response.js';

export async function create(req, res) {
  const holiday = await holidayService.createHoliday(req.user, req.validated.body);
  sendSuccess(res, holiday, { status: 201 });
}

export async function list(req, res) {
  sendSuccess(res, await holidayService.listHolidays(req.validated.query.year));
}

export async function remove(req, res) {
  sendSuccess(res, await holidayService.deleteHoliday(req.user, req.validated.params.id));
}
