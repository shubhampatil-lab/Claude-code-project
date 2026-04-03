import type { Knex } from 'knex';
import supertest from 'supertest';
import { createApp } from '../src/app.js';

export function createTestApp(db: Knex) {
  const app = createApp(db);
  return supertest(app);
}

export async function seedAuthor(db: Knex, overrides: any = {}) {
  const data = {
    first_name: 'Test',
    last_name: 'Author',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
  const [id] = await db('authors').insert(data);
  return { id, ...data };
}

export async function seedBook(db: Knex, authorId: number, overrides: any = {}) {
  const now = new Date().toISOString();
  const data = {
    title: 'Test Book',
    author_id: authorId,
    genre: 'Fiction',
    language: 'en',
    read_status: 'unread',
    date_added: now,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
  const [id] = await db('books').insert(data);
  return { id, ...data };
}

export async function seedCollection(db: Knex, overrides: any = {}) {
  const now = new Date().toISOString();
  const data = {
    name: 'Test Collection',
    is_public: false,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
  const [id] = await db('collections').insert(data);
  return { id, ...data };
}
