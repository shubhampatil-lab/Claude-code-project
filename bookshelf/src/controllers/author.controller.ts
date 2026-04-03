import { Request, Response } from 'express';
import { AuthorService } from '../services/author.service.js';
import { successResponse, paginatedResponse } from '../utils/response.js';

function getService(req: Request) {
  return new AuthorService(req.app.locals.db);
}

function v(res: Response) {
  return res.locals.validated || {};
}

export const authorController = {
  async list(req: Request, res: Response) {
    const service = getService(req);
    const result = await service.list(v(res).query);
    res.json(paginatedResponse(result.data, result.meta));
  },

  async getById(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const author = await service.getById(id);
    res.json(successResponse(author));
  },

  async create(req: Request, res: Response) {
    const service = getService(req);
    const author = await service.create(req.body);
    res.status(201).json(successResponse(author));
  },

  async update(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const author = await service.update(id, req.body);
    res.json(successResponse(author));
  },

  async remove(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    await service.remove(id);
    res.status(204).send();
  },

  async listBooks(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const result = await service.listBooks(id, v(res).query);
    res.json(paginatedResponse(result.data, result.meta));
  },
};
