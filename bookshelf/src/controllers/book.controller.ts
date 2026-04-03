import { Request, Response } from 'express';
import { BookService } from '../services/book.service.js';
import { successResponse, paginatedResponse } from '../utils/response.js';

function getService(req: Request) {
  return new BookService(req.app.locals.db);
}

function v(res: Response) {
  return res.locals.validated || {};
}

export const bookController = {
  async list(req: Request, res: Response) {
    const service = getService(req);
    const result = await service.list(v(res).query);
    res.json(paginatedResponse(result.data, result.meta));
  },

  async getById(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const book = await service.getById(id);
    res.json(successResponse(book));
  },

  async create(req: Request, res: Response) {
    const service = getService(req);
    const book = await service.create(req.body);
    res.status(201).json(successResponse(book));
  },

  async update(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const book = await service.update(id, req.body);
    res.json(successResponse(book));
  },

  async remove(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    await service.remove(id);
    res.status(204).send();
  },
};
