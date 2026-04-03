import { Request, Response } from 'express';
import { CollectionService } from '../services/collection.service.js';
import { successResponse, paginatedResponse } from '../utils/response.js';

function getService(req: Request) {
  return new CollectionService(req.app.locals.db);
}

function v(res: Response) {
  return res.locals.validated || {};
}

export const collectionController = {
  async list(req: Request, res: Response) {
    const service = getService(req);
    const result = await service.list(v(res).query);
    res.json(paginatedResponse(result.data, result.meta));
  },

  async getById(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const collection = await service.getById(id);
    res.json(successResponse(collection));
  },

  async create(req: Request, res: Response) {
    const service = getService(req);
    const collection = await service.create(req.body);
    res.status(201).json(successResponse(collection));
  },

  async update(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const collection = await service.update(id, req.body);
    res.json(successResponse(collection));
  },

  async remove(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    await service.remove(id);
    res.status(204).send();
  },

  async addBook(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const collection = await service.addBook(id, req.body.book_id);
    res.status(201).json(successResponse(collection));
  },

  async removeBook(req: Request, res: Response) {
    const service = getService(req);
    const collectionId = Number(req.params.id);
    const bookId = Number(req.params.book_id);
    await service.removeBook(collectionId, bookId);
    res.status(204).send();
  },

  async reorderBooks(req: Request, res: Response) {
    const service = getService(req);
    const { id } = v(res).params;
    const collection = await service.reorderBooks(id, req.body.book_ids);
    res.json(successResponse(collection));
  },
};
