import type { Knex } from 'knex';
import { BookRepository } from '../repositories/book.repository.js';
import { AuthorRepository } from '../repositories/author.repository.js';
import { NotFoundError, ConflictError, ValidationError } from '../errors/errors.js';
import { sanitizeObject } from '../utils/sanitize.js';
import { buildPaginationMeta } from '../utils/response.js';

export class BookService {
  private repo: BookRepository;
  private authorRepo: AuthorRepository;

  constructor(db: Knex) {
    this.repo = new BookRepository(db);
    this.authorRepo = new AuthorRepository(db);
  }

  async list(options: any) {
    const { data, total } = await this.repo.findAll(options);
    const meta = buildPaginationMeta(total, options.page, options.per_page);
    return { data, meta };
  }

  async getById(id: number) {
    const book = await this.repo.findById(id);
    if (!book) throw new NotFoundError('Book', id);
    return book;
  }

  async create(data: any) {
    // Verify author exists
    const author = await this.authorRepo.findById(data.author_id);
    if (!author) {
      throw new ValidationError([{ field: 'author_id', message: `Author with id ${data.author_id} not found` }]);
    }

    // Check ISBN uniqueness
    if (data.isbn) {
      const existing = await this.repo.findByIsbn(data.isbn);
      if (existing) {
        throw new ConflictError(`A book with ISBN ${data.isbn} already exists`);
      }
    }

    const sanitized = sanitizeObject(data, ['title', 'description']);
    return this.repo.create(sanitized);
  }

  async update(id: number, data: any) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Book', id);

    // If changing author, verify new author exists
    if (data.author_id) {
      const author = await this.authorRepo.findById(data.author_id);
      if (!author) {
        throw new ValidationError([{ field: 'author_id', message: `Author with id ${data.author_id} not found` }]);
      }
    }

    // If changing ISBN, check uniqueness
    if (data.isbn) {
      const dup = await this.repo.findByIsbn(data.isbn, id);
      if (dup) {
        throw new ConflictError(`A book with ISBN ${data.isbn} already exists`);
      }
    }

    const sanitized = sanitizeObject(data, ['title', 'description']);
    return this.repo.update(id, sanitized);
  }

  async remove(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Book', id);
    await this.repo.delete(id);
  }
}
