import { z } from 'zod';
import { paginationSchema, sortOrderSchema } from '../utils/pagination.js';

export const createCollectionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name must be at most 200 characters'),
  description: z.string().max(1000, 'Description must be at most 1000 characters').optional().nullable(),
  is_public: z.boolean().default(false).optional(),
});

export const updateCollectionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name must be at most 200 characters').optional(),
  description: z.string().max(1000, 'Description must be at most 1000 characters').optional().nullable(),
  is_public: z.boolean().optional(),
});

export const listCollectionsQuerySchema = paginationSchema.extend({
  sort_by: z.enum(['name', 'created_at', 'book_count']).default('name'),
  sort_order: sortOrderSchema,
  is_public: z.coerce.boolean().optional(),
  search: z.string().optional(),
});

export const addBookToCollectionSchema = z.object({
  book_id: z.number().int().positive('Book ID must be a positive integer'),
});

export const reorderBooksSchema = z.object({
  book_ids: z.array(z.number().int().positive()).min(0),
});
