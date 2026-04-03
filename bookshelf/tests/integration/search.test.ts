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

describe('GET /api/search', () => {
  it('searches across all types', async () => {
    const author = await seedAuthor(db, { first_name: 'Gabriel', last_name: 'Márquez' });
    await seedBook(db, author.id, { title: 'García chronicles' });
    await seedCollection(db, { name: 'García favorites' });

    const res = await request.get('/api/search?q=garc').expect(200);
    expect(res.body.data.books.length).toBeGreaterThanOrEqual(1);
    expect(res.body.meta.total_results).toBeGreaterThanOrEqual(1);
  });

  it('filters by type', async () => {
    const author = await seedAuthor(db, { first_name: 'Test', last_name: 'Search' });
    await seedBook(db, author.id, { title: 'Search Book' });

    const res = await request.get('/api/search?q=search&type=authors').expect(200);
    expect(res.body.data.authors).toBeDefined();
    expect(res.body.data.books).toBeUndefined();
  });

  it('returns 422 for query shorter than 2 characters', async () => {
    const res = await request.get('/api/search?q=a').expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for missing query', async () => {
    await request.get('/api/search').expect(422);
  });

  it('handles special characters in search', async () => {
    const author = await seedAuthor(db, { first_name: "O'Brien", last_name: 'Test' });
    const res = await request.get("/api/search?q=O'Brien").expect(200);
    expect(res.body.data.authors).toHaveLength(1);
  });
});
