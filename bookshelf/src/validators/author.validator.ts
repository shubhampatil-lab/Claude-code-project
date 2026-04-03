import { z } from 'zod';
import { paginationSchema, sortOrderSchema } from '../utils/pagination.js';

export const createAuthorSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100, 'First name must be at most 100 characters'),
  last_name: z.string().min(1, 'Last name is required').max(100, 'Last name must be at most 100 characters'),
  bio: z.string().max(2000, 'Bio must be at most 2000 characters').optional().nullable(),
  birth_year: z.number().int().max(new Date().getFullYear(), 'Birth year must be at most current year').optional().nullable(),
  death_year: z.number().int().optional().nullable(),
  website: z.string().url('Website must be a valid URL').optional().nullable(),
}).refine(
  (data) => {
    if (data.birth_year != null && data.death_year != null) {
      return data.death_year >= data.birth_year;
    }
    return true;
  },
  { message: 'Death year must be greater than or equal to birth year', path: ['death_year'] }
);

export const updateAuthorSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100, 'First name must be at most 100 characters').optional(),
  last_name: z.string().min(1, 'Last name is required').max(100, 'Last name must be at most 100 characters').optional(),
  bio: z.string().max(2000, 'Bio must be at most 2000 characters').optional().nullable(),
  birth_year: z.number().int().max(new Date().getFullYear(), 'Birth year must be at most current year').optional().nullable(),
  death_year: z.number().int().optional().nullable(),
  website: z.string().url('Website must be a valid URL').optional().nullable(),
}).refine(
  (data) => {
    if (data.birth_year != null && data.death_year != null) {
      return data.death_year >= data.birth_year;
    }
    return true;
  },
  { message: 'Death year must be greater than or equal to birth year', path: ['death_year'] }
);

export const listAuthorsQuerySchema = paginationSchema.extend({
  sort_by: z.enum(['last_name', 'first_name', 'created_at', 'book_count']).default('last_name'),
  sort_order: sortOrderSchema,
  search: z.string().optional(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('ID must be a positive integer'),
});
