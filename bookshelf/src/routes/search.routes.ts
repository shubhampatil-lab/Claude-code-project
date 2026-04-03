import { Router } from 'express';
import { searchController } from '../controllers/search.controller.js';
import { validate } from '../middleware/validate.js';
import { searchQuerySchema } from '../validators/query.validator.js';

export const searchRoutes = Router();

searchRoutes.get('/', validate(searchQuerySchema, 'query'), searchController.search);
