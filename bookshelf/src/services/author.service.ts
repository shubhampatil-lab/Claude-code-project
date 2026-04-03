import type { Knex } from 'knex';
import { AuthorRepository } from '../repositories/author.repository.js';
import { NotFoundError, DependencyExistsError } from '../errors/errors.js';
import { sanitizeObject } from '../utils/sanitize.js';
import { buildPaginationMeta } from '../utils/response.js';
import type { AuthorDetail } from '../types/index.js';

export class AuthorService {
  private repo: AuthorRepository;
  private db: Knex;

  constructor(db: Knex) {
    this.db = db;
    this.repo = new AuthorRepository(db);
  }

  async list(options: {
    page: number;
    per_page: number;
    sort_by: string;
    sort_order: 'asc' | 'desc';
    search?: string;
  }) {
    const { data, total } = await this.repo.findAll(options);
    const meta = buildPaginationMeta(total, options.page, options.per_page);
    return { data, meta };
  }

  async getById(id: number): Promise<AuthorDetail> {
    const author = await this.repo.findById(id);
    if (!author) throw new NotFoundError('Author', id);
    const recent_books = await this.repo.findRecentBooks(id);
    return { ...author, recent_books };
  }

  async create(data: any) {
    const sanitized = sanitizeObject(data, ['first_name', 'last_name', 'bio', 'website']);
    return this.repo.create(sanitized);
  }

  async update(id: number, data: any) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Author', id);
    const sanitized = sanitizeObject(data, ['first_name', 'last_name', 'bio', 'website']);
    return this.repo.update(id, sanitized);
  }

  async remove(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Author', id);
    const bookCount = await this.repo.getBookCount(id);
    if (bookCount > 0) {
      throw new DependencyExistsError(`Cannot delete author: ${bookCount} books are associated with this author`);
    }
    await this.repo.delete(id);
  }

  async listBooks(authorId: number, options: {
    page: number;
    per_page: number;
    sort_by: string;
    sort_order: 'asc' | 'desc';
  }) {
    const author = await this.repo.findById(authorId);
    if (!author) throw new NotFoundError('Author', authorId);

    let query = this.db('books').where('author_id', authorId);
    const [{ count }] = await this.db('books').where('author_id', authorId).count('* as count');
    const total = Number(count);

    const data = await query
      .orderBy(options.sort_by, options.sort_order)
      .limit(options.per_page)
      .offset((options.page - 1) * options.per_page);

    const meta = buildPaginationMeta(total, options.page, options.per_page);
    return { data, meta };
  }
}
