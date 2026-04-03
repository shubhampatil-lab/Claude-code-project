import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import type { Knex } from 'knex';
import { createTestDb, runMigrations, resetDb } from '../setup.js';
import { createTestApp, seedAuthor, seedBook } from '../helpers.js';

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

describe('POST /api/authors', () => {
  it('creates an author with valid data', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Gabriel', last_name: 'García Márquez', bio: 'Colombian novelist', birth_year: 1927, death_year: 2014 })
      .expect(201);

    expect(res.body.data.first_name).toBe('Gabriel');
    expect(res.body.data.last_name).toBe('García Márquez');
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.book_count).toBe(0);
  });

  it('returns 422 for missing required fields', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Gabriel' })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.some((d: any) => d.field === 'last_name')).toBe(true);
  });

  it('returns 422 when death_year < birth_year', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Test', last_name: 'Author', birth_year: 2000, death_year: 1990 })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for invalid website URL', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Test', last_name: 'Author', website: 'not-a-url' })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('creates author with only required fields and applies defaults', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Jane', last_name: 'Doe' })
      .expect(201);

    expect(res.body.data.first_name).toBe('Jane');
    expect(res.body.data.last_name).toBe('Doe');
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.bio).toBeFalsy();
    expect(res.body.data.birth_year).toBeFalsy();
    expect(res.body.data.death_year).toBeFalsy();
    expect(res.body.data.website).toBeFalsy();
    expect(res.body.data.created_at).toBeDefined();
    expect(res.body.data.updated_at).toBeDefined();
    expect(res.body.data.book_count).toBe(0);
  });

  it('returns 422 when first_name exceeds 100 characters', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'a'.repeat(101), last_name: 'Author' })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 when bio exceeds 2000 characters', async () => {
    const res = await request
      .post('/api/authors')
      .send({ first_name: 'Test', last_name: 'Author', bio: 'x'.repeat(2001) })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/authors', () => {
  it('returns paginated list of authors', async () => {
    await seedAuthor(db, { first_name: 'Author', last_name: 'One' });
    await seedAuthor(db, { first_name: 'Author', last_name: 'Two' });

    const res = await request.get('/api/authors').expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.total_items).toBe(2);
    expect(res.body.meta.page).toBe(1);
  });

  it('supports pagination', async () => {
    for (let i = 0; i < 5; i++) {
      await seedAuthor(db, { first_name: `Author`, last_name: `Num${i}` });
    }

    const res = await request.get('/api/authors?page=2&per_page=2').expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.page).toBe(2);
    expect(res.body.meta.total_items).toBe(5);
    expect(res.body.meta.total_pages).toBe(3);
  });

  it('supports search filter', async () => {
    await seedAuthor(db, { first_name: 'Gabriel', last_name: 'Márquez' });
    await seedAuthor(db, { first_name: 'Stephen', last_name: 'King' });

    const res = await request.get('/api/authors?search=gabriel').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].first_name).toBe('Gabriel');
  });

  it('supports sorting', async () => {
    await seedAuthor(db, { first_name: 'Zara', last_name: 'Zzz' });
    await seedAuthor(db, { first_name: 'Alice', last_name: 'Aaa' });

    const res = await request.get('/api/authors?sort_by=last_name&sort_order=asc').expect(200);
    expect(res.body.data[0].last_name).toBe('Aaa');
    expect(res.body.data[1].last_name).toBe('Zzz');
  });

  it('returns empty data for page beyond total', async () => {
    await seedAuthor(db, { first_name: 'Test', last_name: 'Author' });
    const res = await request.get('/api/authors?page=99').expect(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('supports sort_by=book_count', async () => {
    const authorA = await seedAuthor(db, { first_name: 'Few', last_name: 'Books' });
    const authorB = await seedAuthor(db, { first_name: 'Many', last_name: 'Books' });
    await seedBook(db, authorA.id, { title: 'Book 1' });
    await seedBook(db, authorB.id, { title: 'Book 2' });
    await seedBook(db, authorB.id, { title: 'Book 3' });
    await seedBook(db, authorB.id, { title: 'Book 4' });

    const res = await request.get('/api/authors?sort_by=book_count&sort_order=desc').expect(200);
    expect(res.body.data[0].first_name).toBe('Many');
    expect(res.body.data[1].first_name).toBe('Few');
  });

  it('supports sort_by=first_name', async () => {
    await seedAuthor(db, { first_name: 'Zara', last_name: 'Smith' });
    await seedAuthor(db, { first_name: 'Alice', last_name: 'Smith' });

    const res = await request.get('/api/authors?sort_by=first_name&sort_order=asc').expect(200);
    expect(res.body.data[0].first_name).toBe('Alice');
    expect(res.body.data[1].first_name).toBe('Zara');
  });

  it('supports sort_order=desc', async () => {
    await seedAuthor(db, { first_name: 'Alice', last_name: 'Aaa' });
    await seedAuthor(db, { first_name: 'Zara', last_name: 'Zzz' });

    const res = await request.get('/api/authors?sort_by=last_name&sort_order=desc').expect(200);
    expect(res.body.data[0].last_name).toBe('Zzz');
    expect(res.body.data[1].last_name).toBe('Aaa');
  });
});

describe('GET /api/authors/:id', () => {
  it('returns author with book count and recent books', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Book 1' });
    await seedBook(db, author.id, { title: 'Book 2' });

    const res = await request.get(`/api/authors/${author.id}`).expect(200);

    expect(res.body.data.id).toBe(author.id);
    expect(res.body.data.book_count).toBe(2);
    expect(res.body.data.recent_books).toHaveLength(2);
  });

  it('returns 404 for non-existent author', async () => {
    const res = await request.get('/api/authors/999').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns recent_books ordered by date_added descending', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Old Book', date_added: '2020-01-01T00:00:00.000Z' });
    await seedBook(db, author.id, { title: 'New Book', date_added: '2024-01-01T00:00:00.000Z' });
    await seedBook(db, author.id, { title: 'Mid Book', date_added: '2022-06-01T00:00:00.000Z' });

    const res = await request.get(`/api/authors/${author.id}`).expect(200);

    expect(res.body.data.recent_books).toHaveLength(3);
    expect(res.body.data.recent_books[0].title).toBe('New Book');
    expect(res.body.data.recent_books[1].title).toBe('Mid Book');
    expect(res.body.data.recent_books[2].title).toBe('Old Book');
  });

  it('limits recent_books to 5 books', async () => {
    const author = await seedAuthor(db);
    for (let i = 0; i < 7; i++) {
      await seedBook(db, author.id, {
        title: `Book ${i}`,
        date_added: `202${i}-01-01T00:00:00.000Z`,
      });
    }

    const res = await request.get(`/api/authors/${author.id}`).expect(200);

    expect(res.body.data.book_count).toBe(7);
    expect(res.body.data.recent_books).toHaveLength(5);
  });
});

describe('PUT /api/authors/:id', () => {
  it('updates an author with partial data', async () => {
    const author = await seedAuthor(db, { first_name: 'Old', last_name: 'Name' });

    const res = await request
      .put(`/api/authors/${author.id}`)
      .send({ first_name: 'New' })
      .expect(200);

    expect(res.body.data.first_name).toBe('New');
    expect(res.body.data.last_name).toBe('Name');
  });

  it('returns 404 for non-existent author', async () => {
    await request
      .put('/api/authors/999')
      .send({ first_name: 'Test' })
      .expect(404);
  });

  it('returns 422 when update sets death_year < birth_year', async () => {
    const author = await seedAuthor(db, { first_name: 'Test', last_name: 'Author', birth_year: 1950, death_year: 2000 });

    const res = await request
      .put(`/api/authors/${author.id}`)
      .send({ birth_year: 1950, death_year: 1940 })
      .expect(422);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('ignores unknown fields in update', async () => {
    const author = await seedAuthor(db, { first_name: 'Old', last_name: 'Name' });

    const res = await request
      .put(`/api/authors/${author.id}`)
      .send({ first_name: 'New', unknown_field: 'should be ignored', foo: 123 })
      .expect(200);

    expect(res.body.data.first_name).toBe('New');
    expect(res.body.data.unknown_field).toBeUndefined();
    expect(res.body.data.foo).toBeUndefined();
  });
});

describe('DELETE /api/authors/:id', () => {
  it('deletes an author with no books', async () => {
    const author = await seedAuthor(db);
    await request.delete(`/api/authors/${author.id}`).expect(204);

    await request.get(`/api/authors/${author.id}`).expect(404);
  });

  it('returns 409 when author has books', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id);

    const res = await request.delete(`/api/authors/${author.id}`).expect(409);
    expect(res.body.error.code).toBe('DEPENDENCY_EXISTS');
  });

  it('returns 404 for non-existent author', async () => {
    await request.delete('/api/authors/999').expect(404);
  });

  it('full cascade protection flow: create author, add book, fail delete, remove book, succeed delete', async () => {
    const author = await seedAuthor(db, { first_name: 'Cascade', last_name: 'Test' });
    const book = await seedBook(db, author.id, { title: 'Blocking Book' });

    // Attempt to delete author with book -> 409
    const failRes = await request.delete(`/api/authors/${author.id}`).expect(409);
    expect(failRes.body.error.code).toBe('DEPENDENCY_EXISTS');

    // Delete the book first
    await request.delete(`/api/books/${book.id}`).expect(204);

    // Now delete the author -> 204
    await request.delete(`/api/authors/${author.id}`).expect(204);

    // Confirm author is gone
    await request.get(`/api/authors/${author.id}`).expect(404);
  });
});

describe('GET /api/authors/:id/books', () => {
  it('returns books for an author', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Book A' });
    await seedBook(db, author.id, { title: 'Book B' });

    const res = await request.get(`/api/authors/${author.id}/books`).expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.total_items).toBe(2);
  });

  it('returns 404 for non-existent author', async () => {
    await request.get('/api/authors/999/books').expect(404);
  });

  it('supports pagination for author books', async () => {
    const author = await seedAuthor(db);
    for (let i = 0; i < 5; i++) {
      await seedBook(db, author.id, { title: `Book ${i}` });
    }

    const res = await request.get(`/api/authors/${author.id}/books?page=1&per_page=2`).expect(200);

    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.per_page).toBe(2);
    expect(res.body.meta.total_items).toBe(5);
    expect(res.body.meta.total_pages).toBe(3);
  });

  it('supports sort_by=title for author books', async () => {
    const author = await seedAuthor(db);
    await seedBook(db, author.id, { title: 'Zebra' });
    await seedBook(db, author.id, { title: 'Alpha' });
    await seedBook(db, author.id, { title: 'Middle' });

    const res = await request
      .get(`/api/authors/${author.id}/books?sort_by=title&sort_order=asc`)
      .expect(200);

    expect(res.body.data[0].title).toBe('Alpha');
    expect(res.body.data[1].title).toBe('Middle');
    expect(res.body.data[2].title).toBe('Zebra');
  });
});

describe('Pagination edge cases', () => {
  it('returns 422 for per_page=0', async () => {
    const res = await request.get('/api/authors?per_page=0').expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for page=0', async () => {
    const res = await request.get('/api/authors?page=0').expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for page=-1', async () => {
    const res = await request.get('/api/authors?page=-1').expect(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
