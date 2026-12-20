import { Router } from 'express';
import { authRoutes } from './auth.routes.js';
import { employeeRoutes } from './employee.routes.js';
import { healthRoutes } from './health.routes.js';

export const apiRoutes = Router();

apiRoutes.use('/health', healthRoutes);
apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/employees', employeeRoutes);
