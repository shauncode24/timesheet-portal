import * as monthlyReportService from '../services/monthlyReport.service.js';
import * as myReportService from '../services/myReport.service.js';
import { sendCsv } from '../utils/csv.js';
import { sendSuccess } from '../utils/response.js';

export async function mySummary(req, res) {
  const { format, ...query } = req.validated.query;
  const summary = await myReportService.getMySummary(req.user._id, query);
  if (format !== 'csv') return sendSuccess(res, summary);

  const filename = `my-summary_${query.from}_${query.to}.csv`;
  return sendCsv(res, filename, myReportService.mySummaryCsv(summary));
}

export async function monthly(req, res) {
  const { format, ...query } = req.validated.query;
  const grid = await monthlyReportService.getMonthlyGrid(query);
  if (format !== 'csv') return sendSuccess(res, grid);
  return sendCsv(res, `monthly_${query.month}.csv`, monthlyReportService.monthlyCsv(grid));
}
