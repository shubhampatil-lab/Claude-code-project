import { Router } from 'express';
import { collectionController } from '../controllers/collection.controller.js';
import { validate } from '../middleware/validate.js';
import {
  createCollectionSchema,
  updateCollectionSchema,
  listCollectionsQuerySchema,
  addBookToCollectionSchema,
  reorderBooksSchema,
} from '../validators/collection.validator.js';
import { idParamSchema } from '../validators/author.validator.js';

export const collectionRoutes = Router();

collectionRoutes.get('/', validate(listCollectionsQuerySchema, 'query'), collectionController.list);
collectionRoutes.get('/:id', validate(idParamSchema, 'params'), collectionController.getById);
collectionRoutes.post('/', validate(createCollectionSchema, 'body'), collectionController.create);
collectionRoutes.put('/:id', validate(idParamSchema, 'params'), validate(updateCollectionSchema, 'body'), collectionController.update);
collectionRoutes.delete('/:id', validate(idParamSchema, 'params'), collectionController.remove);
collectionRoutes.post('/:id/books', validate(idParamSchema, 'params'), validate(addBookToCollectionSchema, 'body'), collectionController.addBook);
collectionRoutes.delete('/:id/books/:book_id', collectionController.removeBook);
collectionRoutes.put('/:id/books/reorder', validate(idParamSchema, 'params'), validate(reorderBooksSchema, 'body'), collectionController.reorderBooks);
