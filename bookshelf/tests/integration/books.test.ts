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

describe('POST /api/books', () => {
  it('creates a book with valid data', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({
        title: 'One Hundred Years of Solitude',
        isbn: '9780060883287',
        author_id: author.id,
        genre: 'Fiction',
        published_year: 1967,
        rating: 4.5,
        read_status: 'read',
      })
      .expect(201);

    expect(res.body.data.title).toBe('One Hundred Years of Solitude');
    expect(res.body.data.isbn).toBe('9780060883287');
    expect(res.body.data.author).toBeDefined();
  });

  it('returns 422 for missing required fields', async () => {
    const res = await request
      .post('/api/books')
      .send({ title: 'Test' })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for invalid genre', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Drama' })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for invalid ISBN check digit', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', isbn: '9780060883286' })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for non-13-digit ISBN', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', isbn: '123' })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 409 for duplicate ISBN', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { isbn: '9780060883287' });

    const res = await request
      .post('/api/books')
      .send({ title: 'Another', author_id: author.id, genre: 'Fiction', isbn: '9780060883287' })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 422 for non-existent author_id', async () => {
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: 999, genre: 'Fiction' })
      .expect(422);
    expect(res.body.error.details[0].field).toBe('author_id');
  });

  it('validates rating in 0.5 increments', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', rating: 3.7 })
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('accepts rating 0', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', rating: 0 })
      .expect(201);
    expect(res.body.data.rating).toBe(0);
  });

  it('accepts rating 5', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', rating: 5 })
      .expect(201);
    expect(res.body.data.rating).toBe(5);
  });

  it('rejects rating -1', async () => {
    const author = await seedAuthor(db);
    await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', rating: -1 })
      .expect(422);
  });

  it('rejects rating 6', async () => {
    const author = await seedAuthor(db);
    await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction', rating: 6 })
      .expect(422);
  });

  it('defaults language to en', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction' })
      .expect(201);
    expect(res.body.data.language).toBe('en');
  });

  it('defaults read_status to unread', async () => {
    const author = await seedAuthor(db);
    const res = await request
      .post('/api/books')
      .send({ title: 'Test', author_id: author.id, genre: 'Fiction' })
      .expect(201);
    expect(res.body.data.read_status).toBe('unread');
  });
});

describe('GET /api/books', () => {
  it('returns paginated list with author_name', async () => {
    const author = await seedAuthor(db, { first_name: 'Stephen', last_name: 'King' });
    await seedBook(db, author.id, { title: 'It' });

    const res = await request.get('/api/books').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].author_name).toBe('Stephen King');
  });

  it('filters by genre', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'SciFi', genre: 'Science Fiction' });
    await seedBook(db, author.id, { title: 'Mystery', genre: 'Mystery' });

    const res = await request.get('/api/books?genre=Mystery').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Mystery');
  });

  it('filters by read_status', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Read', read_status: 'read' });
    await seedBook(db, author.id, { title: 'Unread', read_status: 'unread' });

    const res = await request.get('/api/books?read_status=read').expect(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('filters by rating range', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Low', rating: 1.0 });
    await seedBook(db, author.id, { title: 'High', rating: 4.5 });

    const res = await request.get('/api/books?rating_min=4&rating_max=5').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('High');
  });

  it('supports search on title', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'The Great Gatsby' });
    await seedBook(db, author.id, { title: 'Moby Dick' });

    const res = await request.get('/api/books?search=gatsby').expect(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('supports combined filters', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'A', genre: 'Fiction', rating: 4.0, read_status: 'read' });
    await seedBook(db, author.id, { title: 'B', genre: 'Fiction', rating: 2.0, read_status: 'read' });
    await seedBook(db, author.id, { title: 'C', genre: 'Mystery', rating: 4.0, read_status: 'read' });

    const res = await request.get('/api/books?genre=Fiction&rating_min=3').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('A');
  });
});

describe('GET /api/books/:id', () => {
  it('returns book with full author object', async () => {
    const author = await seedAuthor(db, { first_name: 'Stephen', last_name: 'King' });
    const book = await seedBook(db, author.id, { title: 'It' });

    const res = await request.get(`/api/books/${book.id}`).expect(200);
    expect(res.body.data.title).toBe('It');
    expect(res.body.data.author.first_name).toBe('Stephen');
  });

  it('returns 404 for non-existent book', async () => {
    await request.get('/api/books/999').expect(404);
  });
});

describe('PUT /api/books/:id', () => {
  it('updates a book partially', async () => {
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id, { title: 'Old Title' });

    const res = await request
      .put(`/api/books/${book.id}`)
      .send({ title: 'New Title' })
      .expect(200);
    expect(res.body.data.title).toBe('New Title');
  });

  it('returns 409 for duplicate ISBN on update', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { isbn: '9780060883287' });
    const book2 = await seedBook(db, author.id, { title: 'Book 2' });

    await request
      .put(`/api/books/${book2.id}`)
      .send({ isbn: '9780060883287' })
      .expect(409);
  });
});

describe('DELETE /api/books/:id', () => {
  it('deletes a book and removes it from collections', async () => {
    const author = await seedAuthor(db);
    const book = await seedBook(db, author.id);
    const collection = await seedCollection(db);
    await db('collection_books').insert({ collection_id: collection.id, book_id: book.id, position: 1 });

    await request.delete(`/api/books/${book.id}`).expect(204);

    // Verify removed from collection
    const rows = await db('collection_books').where('book_id', book.id);
    expect(rows).toHaveLength(0);
  });

  it('returns 404 for non-existent book', async () => {
    await request.delete('/api/books/999').expect(404);
  });
});
