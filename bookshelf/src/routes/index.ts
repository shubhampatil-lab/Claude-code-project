import { Router } from 'express';
import { authorRoutes } from './author.routes.js';
import { bookRoutes } from './book.routes.js';
import { collectionRoutes } from './collection.routes.js';
import { searchRoutes } from './search.routes.js';
import { statsRoutes } from './stats.routes.js';

export const routes = Router();

routes.use('/api/authors', authorRoutes);
routes.use('/api/books', bookRoutes);
routes.use('/api/collections', collectionRoutes);
routes.use('/api/search', searchRoutes);
routes.use('/api/stats', statsRoutes);
