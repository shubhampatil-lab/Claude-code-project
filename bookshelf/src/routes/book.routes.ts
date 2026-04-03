import { Router } from 'express';
import { bookController } from '../controllers/book.controller.js';
import { validate } from '../middleware/validate.js';
import { createBookSchema, updateBookSchema, listBooksQuerySchema } from '../validators/book.validator.js';
import { idParamSchema } from '../validators/author.validator.js';

export const bookRoutes = Router();

bookRoutes.get('/', validate(listBooksQuerySchema, 'query'), bookController.list);
bookRoutes.get('/:id', validate(idParamSchema, 'params'), bookController.getById);
bookRoutes.post('/', validate(createBookSchema, 'body'), bookController.create);
bookRoutes.put('/:id', validate(idParamSchema, 'params'), validate(updateBookSchema, 'body'), bookController.update);
bookRoutes.delete('/:id', validate(idParamSchema, 'params'), bookController.remove);
