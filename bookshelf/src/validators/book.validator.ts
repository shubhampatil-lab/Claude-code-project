import { z } from 'zod';
import { ALLOWED_GENRES, READ_STATUSES } from '../types/index.js';
import { validateIsbn13CheckDigit } from '../utils/isbn.js';
import { paginationSchema, sortOrderSchema } from '../utils/pagination.js';

const isbnSchema = z.string()
  .regex(/^\d{13}$/, 'ISBN must be exactly 13 digits')
  .refine(validateIsbn13CheckDigit, 'ISBN-13 check digit is invalid');

const ratingSchema = z.number()
  .min(0, 'Rating must be at least 0')
  .max(5, 'Rating must be at most 5')
  .refine((v) => v % 0.5 === 0, 'Rating must be in 0.5 increments');

export const createBookSchema = z.object({
  title: z.string().min(1, 'Title is required').max(300, 'Title must be at most 300 characters'),
  isbn: isbnSchema.optional().nullable(),
  author_id: z.number().int().positive('Author ID must be a positive integer'),
  published_year: z.number().int().min(1000, 'Published year must be at least 1000').max(new Date().getFullYear(), 'Published year must be at most current year').optional().nullable(),
  genre: z.enum(ALLOWED_GENRES as any as [string, ...string[]], { message: 'Invalid genre' }),
  description: z.string().max(5000, 'Description must be at most 5000 characters').optional().nullable(),
  page_count: z.number().int().positive('Page count must be a positive integer').optional().nullable(),
  language: z.string().min(2).max(10).default('en').optional(),
  rating: ratingSchema.optional().nullable(),
  read_status: z.enum(READ_STATUSES as any as [string, ...string[]]).default('unread').optional(),
});

export const updateBookSchema = z.object({
  title: z.string().min(1, 'Title is required').max(300, 'Title must be at most 300 characters').optional(),
  isbn: isbnSchema.optional().nullable(),
  author_id: z.number().int().positive('Author ID must be a positive integer').optional(),
  published_year: z.number().int().min(1000).max(new Date().getFullYear()).optional().nullable(),
  genre: z.enum(ALLOWED_GENRES as any as [string, ...string[]], { message: 'Invalid genre' }).optional(),
  description: z.string().max(5000).optional().nullable(),
  page_count: z.number().int().positive().optional().nullable(),
  language: z.string().min(2).max(10).optional(),
  rating: ratingSchema.optional().nullable(),
  read_status: z.enum(READ_STATUSES as any as [string, ...string[]]).optional(),
});

export const listBooksQuerySchema = paginationSchema.extend({
  sort_by: z.enum(['title', 'published_year', 'date_added', 'rating', 'page_count']).default('date_added'),
  sort_order: sortOrderSchema,
  genre: z.string().optional(),
  read_status: z.enum(READ_STATUSES as any as [string, ...string[]]).optional(),
  author_id: z.coerce.number().int().positive().optional(),
  language: z.string().optional(),
  rating_min: z.coerce.number().min(0).max(5).optional(),
  rating_max: z.coerce.number().min(0).max(5).optional(),
  published_year_min: z.coerce.number().int().optional(),
  published_year_max: z.coerce.number().int().optional(),
  search: z.string().optional(),
});
