import type { Knex } from 'knex';
import { CollectionRepository } from '../repositories/collection.repository.js';
import { BookRepository } from '../repositories/book.repository.js';
import { NotFoundError, ConflictError, ValidationError } from '../errors/errors.js';
import { sanitizeObject } from '../utils/sanitize.js';
import { buildPaginationMeta } from '../utils/response.js';

export class CollectionService {
  private repo: CollectionRepository;
  private bookRepo: BookRepository;

  constructor(db: Knex) {
    this.repo = new CollectionRepository(db);
    this.bookRepo = new BookRepository(db);
  }

  async list(options: any) {
    const { data, total } = await this.repo.findAll(options);
    const meta = buildPaginationMeta(total, options.page, options.per_page);
    return { data, meta };
  }

  async getById(id: number) {
    const collection = await this.repo.findByIdWithBooks(id);
    if (!collection) throw new NotFoundError('Collection', id);
    return collection;
  }

  async create(data: any) {
    // Check name uniqueness
    if (data.name) {
      const existing = await this.repo.findByName(data.name);
      if (existing) {
        throw new ConflictError(`A collection with name "${data.name}" already exists`);
      }
    }
    const sanitized = sanitizeObject(data, ['name', 'description']);
    return this.repo.create(sanitized);
  }

  async update(id: number, data: any) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Collection', id);

    // Check name uniqueness if changing
    if (data.name) {
      const dup = await this.repo.findByName(data.name, id);
      if (dup) {
        throw new ConflictError(`A collection with name "${data.name}" already exists`);
      }
    }

    const sanitized = sanitizeObject(data, ['name', 'description']);
    return this.repo.update(id, sanitized);
  }

  async remove(id: number) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError('Collection', id);
    await this.repo.delete(id);
  }

  async addBook(collectionId: number, bookId: number) {
    const collection = await this.repo.findById(collectionId);
    if (!collection) throw new NotFoundError('Collection', collectionId);

    const bookExists = await this.bookRepo.exists(bookId);
    if (!bookExists) throw new NotFoundError('Book', bookId);

    const alreadyIn = await this.repo.isBookInCollection(collectionId, bookId);
    if (alreadyIn) {
      throw new ConflictError('Book already exists in this collection');
    }

    await this.repo.addBook(collectionId, bookId);
    return this.repo.findByIdWithBooks(collectionId);
  }

  async removeBook(collectionId: number, bookId: number) {
    const collection = await this.repo.findById(collectionId);
    if (!collection) throw new NotFoundError('Collection', collectionId);

    const removed = await this.repo.removeBook(collectionId, bookId);
    if (!removed) {
      throw new NotFoundError('Book in collection', bookId);
    }
  }

  async reorderBooks(collectionId: number, bookIds: number[]) {
    const collection = await this.repo.findById(collectionId);
    if (!collection) throw new NotFoundError('Collection', collectionId);

    const currentIds = await this.repo.getBookIdsInCollection(collectionId);
    const sortedCurrent = [...currentIds].sort((a, b) => a - b);
    const sortedNew = [...bookIds].sort((a, b) => a - b);

    // Check for duplicates
    const uniqueNew = [...new Set(bookIds)];
    if (uniqueNew.length !== bookIds.length) {
      throw new ValidationError([{ field: 'book_ids', message: 'Duplicate book IDs are not allowed' }]);
    }

    // Check sets match
    if (sortedCurrent.length !== sortedNew.length || !sortedCurrent.every((v, i) => v === sortedNew[i])) {
      throw new ValidationError([{
        field: 'book_ids',
        message: 'book_ids must contain exactly the same set of books currently in the collection',
      }]);
    }

    await this.repo.reorderBooks(collectionId, bookIds);
    return this.repo.findByIdWithBooks(collectionId);
  }
}
