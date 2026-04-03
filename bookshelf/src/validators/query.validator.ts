import { z } from 'zod';
import { paginationSchema } from '../utils/pagination.js';

export const searchQuerySchema = paginationSchema.extend({
  q: z.string().min(2, 'Search query must be at least 2 characters'),
  type: z.enum(['books', 'authors', 'collections']).optional(),
});
