import { Router } from 'express';
import { authorController } from '../controllers/author.controller.js';
import { validate } from '../middleware/validate.js';
import { createAuthorSchema, updateAuthorSchema, listAuthorsQuerySchema, idParamSchema } from '../validators/author.validator.js';
import { listBooksQuerySchema } from '../validators/book.validator.js';

export const authorRoutes = Router();

authorRoutes.get('/', validate(listAuthorsQuerySchema, 'query'), authorController.list);
authorRoutes.get('/:id', validate(idParamSchema, 'params'), authorController.getById);
authorRoutes.post('/', validate(createAuthorSchema, 'body'), authorController.create);
authorRoutes.put('/:id', validate(idParamSchema, 'params'), validate(updateAuthorSchema, 'body'), authorController.update);
authorRoutes.delete('/:id', validate(idParamSchema, 'params'), authorController.remove);
authorRoutes.get('/:id/books', validate(idParamSchema, 'params'), validate(listBooksQuerySchema, 'query'), authorController.listBooks);
