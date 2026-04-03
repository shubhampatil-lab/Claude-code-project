import type { Knex } from 'knex';
import type { Book } from '../types/index.js';

export class BookRepository {
  constructor(private db: Knex) {}

  async findAll(options: {
    page: number;
    per_page: number;
    sort_by: string;
    sort_order: 'asc' | 'desc';
    genre?: string;
    read_status?: string;
    author_id?: number;
    language?: string;
    rating_min?: number;
    rating_max?: number;
    published_year_min?: number;
    published_year_max?: number;
    search?: string;
  }): Promise<{ data: any[]; total: number }> {
    let query = this.db('books')
      .select('books.*')
      .select(this.db.raw("(SELECT first_name || ' ' || last_name FROM authors WHERE authors.id = books.author_id) as author_name"));

    let countQuery = this.db('books');

    const applyFilters = (q: Knex.QueryBuilder) => {
      if (options.genre) q = q.where('books.genre', options.genre);
      if (options.read_status) q = q.where('books.read_status', options.read_status);
      if (options.author_id) q = q.where('books.author_id', options.author_id);
      if (options.language) q = q.where('books.language', options.language);
      if (options.rating_min != null) q = q.where('books.rating', '>=', options.rating_min);
      if (options.rating_max != null) q = q.where('books.rating', '<=', options.rating_max);
      if (options.published_year_min != null) q = q.where('books.published_year', '>=', options.published_year_min);
      if (options.published_year_max != null) q = q.where('books.published_year', '<=', options.published_year_max);
      if (options.search) {
        const search = `%${options.search}%`;
        q = q.where(function () {
          this.where('books.title', 'like', search).orWhere('books.description', 'like', search);
        });
      }
      return q;
    };

    query = applyFilters(query);
    countQuery = applyFilters(countQuery);

    const [{ count }] = await countQuery.count('* as count');
    const total = Number(count);

    const data = await query
      .orderBy(`books.${options.sort_by}`, options.sort_order)
      .limit(options.per_page)
      .offset((options.page - 1) * options.per_page);

    return { data, total };
  }

  async findById(id: number): Promise<any | null> {
    const book = await this.db('books')
      .select('books.*')
      .where('books.id', id)
      .first();
    if (!book) return null;

    const author = await this.db('authors').where('id', book.author_id).first();
    return { ...book, author };
  }

  async findByIsbn(isbn: string, excludeId?: number): Promise<Book | null> {
    let query = this.db('books').where('isbn', isbn);
    if (excludeId) query = query.whereNot('id', excludeId);
    const book = await query.first();
    return book || null;
  }

  async create(data: Partial<Book>): Promise<any> {
    const now = new Date().toISOString();
    const [id] = await this.db('books').insert({
      ...data,
      date_added: now,
      created_at: now,
      updated_at: now,
    });
    return this.findById(id);
  }

  async update(id: number, data: Partial<Book>): Promise<any | null> {
    const now = new Date().toISOString();
    const updated = await this.db('books')
      .where('id', id)
      .update({ ...data, updated_at: now });
    if (updated === 0) return null;
    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await this.db('books').where('id', id).delete();
    return deleted > 0;
  }

  async exists(id: number): Promise<boolean> {
    const result = await this.db('books').where('id', id).first();
    return !!result;
  }
}
