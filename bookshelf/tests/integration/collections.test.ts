import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import type { Knex } from 'knex';
import { createTestDb, runMigrations, resetDb } from '../setup.js';
import { createTestApp, seedAuthor, seedBook, seedCollection } from '../helpers.js';

let db: Knex;
let request: ReturnType<typeof createTestApp>;

beforeAll(async () => {
  db = createTestDb();
  await runMigrations(db);
  request = createTestApp(db);
});

beforeEach(async () => {
  await resetDb(db);
});

describe('POST /api/collections', () => {
  it('creates a collection', async () => {
    const res = await request
      .post('/api/collections')
      .send({ name: 'Summer Reading', description: 'Books for summer' })
      .expect(201);

    expect(res.body.data.name).toBe('Summer Reading');
    expect(res.body.data.is_public).toBeFalsy();
    expect(res.body.data.book_count).toBe(0);
  });

  it('returns 409 for duplicate name', async () => {
    await seedCollection(db, { name: 'Unique' });
    const res = await request
      .post('/api/collections')
      .send({ name: 'Unique' })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('GET /api/collections', () => {
  it('returns paginated list with book_count', async () => {
    const col = await seedCollection(db, { name: 'Col1' });
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id);
    await db('collection_books').insert({ collection_id: col.id, book_id: book.id, position: 1 });

    const res = await request.get('/api/collections').expect(200);
    expect(res.body.data[0].book_count).toBe(1);
  });

  it('supports search', async () => {
    await seedCollection(db, { name: 'Classics' });
    await seedCollection(db, { name: 'Modern' });

    const res = await request.get('/api/collections?search=classic').expect(200);
    expect(res.body.data).toHaveLength(1);
  });
});

describe('GET /api/collections/:id', () => {
  it('returns collection with ordered books', async () => {
    const col = await seedCollection(db, { name: 'My List' });
    const author = await seedAuthor(db, { first_name: 'A', last_name: 'B' });
    const book1 = await seedBook(db, author.id, { title: 'First' });
    const book2 = await seedBook(db, author.id, { title: 'Second' });
    await db('collection_books').insert([
      { collection_id: col.id, book_id: book1.id, position: 1 },
      { collection_id: col.id, book_id: book2.id, position: 2 },
    ]);

    const res = await request.get(`/api/collections/${col.id}`).expect(200);
    expect(res.body.data.books).toHaveLength(2);
    expect(res.body.data.books[0].title).toBe('First');
    expect(res.body.data.books[0].author_name).toBe('A B');
  });

  it('returns 404 for non-existent collection', async () => {
    await request.get('/api/collections/999').expect(404);
  });
});

describe('POST /api/collections/:id/books', () => {
  it('adds a book to collection', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id);

    const res = await request
      .post(`/api/collections/${col.id}/books`)
      .send({ book_id: book.id })
      .expect(201);

    expect(res.body.data.books).toHaveLength(1);
  });

  it('returns 409 for duplicate book in collection', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id);
    await db('collection_books').insert({ collection_id: col.id, book_id: book.id, position: 1 });

    const res = await request
      .post(`/api/collections/${col.id}/books`)
      .send({ book_id: book.id })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 404 for non-existent book', async () => {
    const col = await seedCollection(db);
    await request
      .post(`/api/collections/${col.id}/books`)
      .send({ book_id: 999 })
      .expect(404);
  });
});

describe('DELETE /api/collections/:id/books/:book_id', () => {
  it('removes book and recalculates positions', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const b1 = await seedBook(db, author.id, { title: 'B1' });
    const b2 = await seedBook(db, author.id, { title: 'B2' });
    const b3 = await seedBook(db, author.id, { title: 'B3' });
    await db('collection_books').insert([
      { collection_id: col.id, book_id: b1.id, position: 1 },
      { collection_id: col.id, book_id: b2.id, position: 2 },
      { collection_id: col.id, book_id: b3.id, position: 3 },
    ]);

    await request.delete(`/api/collections/${col.id}/books/${b2.id}`).expect(204);

    // Verify positions are contiguous
    const rows = await db('collection_books')
      .where('collection_id', col.id)
      .orderBy('position');
    expect(rows).toHaveLength(2);
    expect(rows[0].position).toBe(1);
    expect(rows[1].position).toBe(2);
    expect(rows[0].book_id).toBe(b1.id);
    expect(rows[1].book_id).toBe(b3.id);
  });
});

describe('PUT /api/collections/:id/books/reorder', () => {
  it('reorders books in collection', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const b1 = await seedBook(db, author.id, { title: 'B1' });
    const b2 = await seedBook(db, author.id, { title: 'B2' });
    const b3 = await seedBook(db, author.id, { title: 'B3' });
    await db('collection_books').insert([
      { collection_id: col.id, book_id: b1.id, position: 1 },
      { collection_id: col.id, book_id: b2.id, position: 2 },
      { collection_id: col.id, book_id: b3.id, position: 3 },
    ]);

    const res = await request
      .put(`/api/collections/${col.id}/books/reorder`)
      .send({ book_ids: [b3.id, b1.id, b2.id] })
      .expect(200);

    expect(res.body.data.books[0].title).toBe('B3');
    expect(res.body.data.books[1].title).toBe('B1');
    expect(res.body.data.books[2].title).toBe('B2');
  });

  it('returns 422 for mismatched book set', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const b1 = await seedBook(db, author.id, { title: 'B1' });
    await db('collection_books').insert({ collection_id: col.id, book_id: b1.id, position: 1 });

    const res = await request
      .put(`/api/collections/${col.id}/books/reorder`)
      .send({ book_ids: [b1.id, 999] })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for duplicate book IDs', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const b1 = await seedBook(db, author.id, { title: 'B1' });
    await db('collection_books').insert({ collection_id: col.id, book_id: b1.id, position: 1 });

    const res = await request
      .put(`/api/collections/${col.id}/books/reorder`)
      .send({ book_ids: [b1.id, b1.id] })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('DELETE /api/collections/:id', () => {
  it('deletes collection but not the books', async () => {
    const col = await seedCollection(db);
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id);
    await db('collection_books').insert({ collection_id: col.id, book_id: book.id, position: 1 });

    await request.delete(`/api/collections/${col.id}`).expect(204);

    // Book still exists
    const bookRow = await db('books').where('id', book.id).first();
    expect(bookRow).toBeDefined();

    // Collection gone
    const colRow = await db('collections').where('id', col.id).first();
    expect(colRow).toBeUndefined();
  });
});
