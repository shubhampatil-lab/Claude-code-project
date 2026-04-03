import type { Knex } from 'knex';
import type { Collection, CollectionWithCount } from '../types/index.js';

export class CollectionRepository {
  constructor(private db: Knex) {}

  async findAll(options: {
    page: number;
    per_page: number;
    sort_by: string;
    sort_order: 'asc' | 'desc';
    is_public?: boolean;
    search?: string;
  }): Promise<{ data: CollectionWithCount[]; total: number }> {
    let query = this.db('collections')
      .select('collections.*')
      .select(this.db.raw('(SELECT COUNT(*) FROM collection_books WHERE collection_books.collection_id = collections.id) as book_count'));

    let countQuery = this.db('collections');

    if (options.is_public !== undefined) {
      query = query.where('collections.is_public', options.is_public ? 1 : 0);
      countQuery = countQuery.where('is_public', options.is_public ? 1 : 0);
    }
    if (options.search) {
      const search = `%${options.search}%`;
      query = query.where(function () {
        this.where('collections.name', 'like', search).orWhere('collections.description', 'like', search);
      });
      countQuery = countQuery.where(function () {
        this.where('name', 'like', search).orWhere('description', 'like', search);
      });
    }

    const [{ count }] = await countQuery.count('* as count');
    const total = Number(count);

    const sortColumn = options.sort_by === 'book_count' ? 'book_count' : `collections.${options.sort_by}`;
    const data = await query
      .orderBy(sortColumn, options.sort_order)
      .limit(options.per_page)
      .offset((options.page - 1) * options.per_page);

    return { data, total };
  }

  async findById(id: number): Promise<CollectionWithCount | null> {
    const collection = await this.db('collections')
      .select('collections.*')
      .select(this.db.raw('(SELECT COUNT(*) FROM collection_books WHERE collection_books.collection_id = collections.id) as book_count'))
      .where('collections.id', id)
      .first();
    return collection || null;
  }

  async findByIdWithBooks(id: number): Promise<any | null> {
    const collection = await this.findById(id);
    if (!collection) return null;

    const books = await this.db('collection_books')
      .join('books', 'collection_books.book_id', 'books.id')
      .join('authors', 'books.author_id', 'authors.id')
      .where('collection_books.collection_id', id)
      .orderBy('collection_books.position', 'asc')
      .select(
        'books.*',
        'collection_books.position',
        this.db.raw("authors.first_name || ' ' || authors.last_name as author_name")
      );

    return { ...collection, books };
  }

  async findByName(name: string, excludeId?: number): Promise<Collection | null> {
    let query = this.db('collections').where('name', name);
    if (excludeId) query = query.whereNot('id', excludeId);
    const collection = await query.first();
    return collection || null;
  }

  async create(data: Partial<Collection>): Promise<CollectionWithCount> {
    const now = new Date().toISOString();
    const [id] = await this.db('collections').insert({
      ...data,
      created_at: now,
      updated_at: now,
    });
    return (await this.findById(id))!;
  }

  async update(id: number, data: Partial<Collection>): Promise<CollectionWithCount | null> {
    const now = new Date().toISOString();
    const updated = await this.db('collections')
      .where('id', id)
      .update({ ...data, updated_at: now });
    if (updated === 0) return null;
    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const deleted = await this.db('collections').where('id', id).delete();
    return deleted > 0;
  }

  async addBook(collectionId: number, bookId: number): Promise<void> {
    const maxPos = await this.db('collection_books')
      .where('collection_id', collectionId)
      .max('position as max_position')
      .first();
    const position = (maxPos?.max_position ?? 0) + 1;
    await this.db('collection_books').insert({
      collection_id: collectionId,
      book_id: bookId,
      position,
    });
  }

  async isBookInCollection(collectionId: number, bookId: number): Promise<boolean> {
    const row = await this.db('collection_books')
      .where({ collection_id: collectionId, book_id: bookId })
      .first();
    return !!row;
  }

  async removeBook(collectionId: number, bookId: number): Promise<boolean> {
    const deleted = await this.db('collection_books')
      .where({ collection_id: collectionId, book_id: bookId })
      .delete();
    if (deleted === 0) return false;

    // Recalculate positions
    const remaining = await this.db('collection_books')
      .where('collection_id', collectionId)
      .orderBy('position', 'asc');

    for (let i = 0; i < remaining.length; i++) {
      await this.db('collection_books')
        .where({ collection_id: collectionId, book_id: remaining[i].book_id })
        .update({ position: i + 1 });
    }
    return true;
  }

  async getBookIdsInCollection(collectionId: number): Promise<number[]> {
    const rows = await this.db('collection_books')
      .where('collection_id', collectionId)
      .orderBy('position', 'asc')
      .select('book_id');
    return rows.map((r: any) => r.book_id);
  }

  async reorderBooks(collectionId: number, bookIds: number[]): Promise<void> {
    await this.db.transaction(async (trx) => {
      for (let i = 0; i < bookIds.length; i++) {
        await trx('collection_books')
          .where({ collection_id: collectionId, book_id: bookIds[i] })
          .update({ position: i + 1 });
      }
    });
  }
}
