import { Request, Response } from 'express';
import { SearchService } from '../services/search.service.js';

export const searchController = {
  async search(req: Request, res: Response) {
    const service = new SearchService(req.app.locals.db);
    const validated = res.locals.validated?.query || req.query;
    const result = await service.search(validated);
    res.json(result);
  },
};
