import { complianceCsv, getCompliance } from '../services/compliance.service.js';
import * as monthlyReportService from '../services/monthlyReport.service.js';
import * as myReportService from '../services/myReport.service.js';
import * as totalsService from '../services/totalsReport.service.js';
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

// The employee and project totals differ only in which report and CSV layout they use.
const totalsHandler = (name, getReport, toCsv) => async (req, res) => {
  const { format, ...query } = req.validated.query;
  const report = await getReport(query);
  if (format !== 'csv') return sendSuccess(res, report);
  return sendCsv(res, `${name}_${query.from}_${query.to}.csv`, toCsv(report));
};

export const employeeTotals = totalsHandler(
  'employee-totals',
  totalsService.getEmployeeTotals,
  totalsService.employeeTotalsCsv,
);

export const projectTotals = totalsHandler(
  'project-totals',
  totalsService.getProjectTotals,
  totalsService.projectTotalsCsv,
);

export async function compliance(req, res) {
  const { format, ...query } = req.validated.query;
  const report = await getCompliance(query);
  if (format !== 'csv') return sendSuccess(res, report);
  return sendCsv(res, `compliance_${query.from}_${query.to}.csv`, complianceCsv(report));
}
