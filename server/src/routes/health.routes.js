import { Router } from 'express';
import { readHealth } from '../controllers/health.controller.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const healthRoutes = Router();

healthRoutes.get('/', asyncHandler(readHealth));
