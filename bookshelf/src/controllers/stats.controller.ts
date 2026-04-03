import { Request, Response } from 'express';
import { StatsService } from '../services/stats.service.js';
import { successResponse } from '../utils/response.js';

export const statsController = {
  async getStats(req: Request, res: Response) {
    const service = new StatsService(req.app.locals.db);
    const stats = await service.getStats();
    res.json(successResponse(stats));
  },
};
