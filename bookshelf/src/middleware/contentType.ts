import { Request, Response, NextFunction } from 'express';
import { BadRequestError } from '../errors/errors.js';

export function contentTypeCheck(req: Request, _res: Response, next: NextFunction): void {
  if ((req.method === 'POST' || req.method === 'PUT') && req.headers['content-type']) {
    const ct = req.headers['content-type'];
    if (!ct.includes('application/json')) {
      throw new BadRequestError('Content-Type must be application/json');
    }
  }
  if ((req.method === 'POST' || req.method === 'PUT') && !req.headers['content-type']) {
    throw new BadRequestError('Content-Type header is required for POST/PUT requests');
  }
  next();
}
