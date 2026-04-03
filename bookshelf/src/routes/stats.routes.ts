import { Router } from 'express';
import { statsController } from '../controllers/stats.controller.js';

export const statsRoutes = Router();

statsRoutes.get('/', statsController.getStats);
