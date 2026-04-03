import type { Knex } from 'knex';
import type { Author, AuthorWithCount } from '../types/index.js';

export class AuthorRepository {
  constructor(private db: Knex) {}

  async findAll(options: {
    page: number;
    per_page: number;
    sort_by: string;
    sort_order: 'asc' | 'desc';
    search?: string;
  }): Promise<{ data: AuthorWithCount[]; total: number }> {
    let query = this.db('authors')
      .select('authors.*')
      .select(this.db.raw('(SELECT COUNT(*) FROM books WHERE books.author_id = authors.id) as book_count'));

    let countQuery = this.db('authors');

    if (options.search) {
      const search = `%${options.search}%`;
      query = query.where(function () {
        this.where('first_name', 'like', search).orWhere('last_name', 'like', search);
      });
      countQuery = countQuery.where(function () {
        this.where('first_name', 'like', search).orWhere('last_name', 'like', search);
      });
    }

    const [{ count }] = await countQuery.count('* as count');
    const total = Number(count);

    const data = await query
      .orderBy(options.sort_by === 'book_count' ? 'book_count' : `authors.${options.sort_by}`, options.sort_order)
      .limit(options.per_page)
      .offset((options.page - 1) * options.per_page);

    return { data, total };
  }

  async findById(id: number): Promise<AuthorWithCount | null> {
    const author = await this.db('authors')
      .select('authors.*')
      .select(this.db.raw('(SELECT COUNT(*) FROM books WHERE books.author_id = authors.id) as book_count'))
      .where('authors.id', id)
      .first();
    return author || null;
  }

  async findRecentBooks(authorId: number, limit: number = 5) {
    return this.db('books')
      .where('author_id', authorId)
      .orderBy('date_added', 'desc')
      .limit(limit);
  }

  async create(data: Partial<Author>): Promise<AuthorWithCount> {
    const now = new Date().toISOString();
    const [id] = await this.db('authors').insert({
      ...data,
      created_at: now,
      updated_at: now,
    });
    return (await this.findById(id))!;
  }

  async update(id: number, data: Partial<Author>): Promise<AuthorWithCount | null> {
    const now = new Date().toISOString();
    const updated = await this.db('authors')
      .where('id', id)
      .update({ ...data, updated_at: now });
    if (updated === 0) return null;
    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await this.db('authors').where('id', id).delete();
    return deleted > 0;
  }

  async getBookCount(id: number): Promise<number> {
    const [{ count }] = await this.db('books').where('author_id', id).count('* as count');
    return Number(count);
  }
}
