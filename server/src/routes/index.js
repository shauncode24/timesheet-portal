import { Router } from 'express';
import { approvalRoutes } from './approval.routes.js';
import { auditRoutes } from './audit.routes.js';
import { authRoutes } from './auth.routes.js';
import { dashboardRoutes } from './dashboard.routes.js';
import { docsRoutes } from './docs.routes.js';
import { employeeRoutes } from './employee.routes.js';
import { healthRoutes } from './health.routes.js';
import { holidayRoutes } from './holiday.routes.js';
import { projectRoutes } from './project.routes.js';
import { reportRoutes } from './report.routes.js';
import { taskRoutes } from './task.routes.js';
import { timesheetRoutes } from './timesheet.routes.js';

export const apiRoutes = Router();

apiRoutes.use('/docs', docsRoutes);
apiRoutes.use('/health', healthRoutes);
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/employees', employeeRoutes);
apiRoutes.use('/projects', projectRoutes);
apiRoutes.use('/tasks', taskRoutes);
apiRoutes.use('/holidays', holidayRoutes);
apiRoutes.use('/timesheets', timesheetRoutes);
apiRoutes.use('/reports', reportRoutes);
apiRoutes.use('/approvals', approvalRoutes);
apiRoutes.use('/audit-logs', auditRoutes);
apiRoutes.use('/dashboard', dashboardRoutes);
