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

describe('GET /api/stats', () => {
  it('returns correct stats with empty database', async () => {
    const res = await request.get('/api/stats').expect(200);

    expect(res.body.data.total_books).toBe(0);
    expect(res.body.data.total_authors).toBe(0);
    expect(res.body.data.total_collections).toBe(0);
    expect(res.body.data.books_by_status).toEqual({ read: 0, reading: 0, unread: 0 });
    expect(res.body.data.books_by_genre).toEqual([]);
    expect(res.body.data.average_rating).toBeNull();
    expect(res.body.data.total_pages).toBe(0);
  });

  it('returns correct stats with data', async () => {
    const author1 = await seedAuthor(db, { first_name: 'Author', last_name: 'One' });
    const author2 = await seedAuthor(db, { first_name: 'Author', last_name: 'Two' });
    await seedBook(db, author1.id, { title: 'B1', genre: 'Fiction', rating: 4.0, read_status: 'read', page_count: 200, published_year: 2024 });
    await seedBook(db, author1.id, { title: 'B2', genre: 'Fiction', rating: 3.0, read_status: 'reading', page_count: 300, published_year: 2023 });
    await seedBook(db, author2.id, { title: 'B3', genre: 'Mystery', read_status: 'unread', page_count: 150 });
    await seedCollection(db, { name: 'Col1' });

    const res = await request.get('/api/stats').expect(200);
    const data = res.body.data;

    expect(data.total_books).toBe(3);
    expect(data.total_authors).toBe(2);
    expect(data.total_collections).toBe(1);
    expect(data.books_by_status.read).toBe(1);
    expect(data.books_by_status.reading).toBe(1);
    expect(data.books_by_status.unread).toBe(1);
    expect(data.books_by_genre).toHaveLength(2);
    expect(data.average_rating).toBe(3.5);
    expect(data.total_pages).toBe(650);
    expect(data.top_authors).toHaveLength(2);
    expect(data.top_authors[0].book_count).toBe(2);
  });

  it('calculates average_rating excluding unrated books', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Rated', rating: 4.0 });
    await seedBook(db, author.id, { title: 'Unrated' }); // no rating

    const res = await request.get('/api/stats').expect(200);
    expect(res.body.data.average_rating).toBe(4.0);
  });
});
