import knex from 'knex';
import type { Knex } from 'knex';

export function createTestDb(): Knex {
  const db = knex({
    client: 'better-sqlite3',
    connection: { filename: ':memory:' },
    useNullAsDefault: true,
    pool: {
      afterCreate(conn: any, cb: (err: Error | null) => void) {
        conn.pragma('journal_mode = WAL');
        conn.pragma('foreign_keys = ON');
        cb(null);
      },
    },
  });
  return db;
}

export async function runMigrations(db: Knex): Promise<void> {
  // Create tables inline to avoid knex file-based migration issues with TS in vitest
  await db.schema.createTable('authors', (table) => {
    table.increments('id').primary();
    table.string('first_name', 100).notNullable();
    table.string('last_name', 100).notNullable();
    table.text('bio');
    table.integer('birth_year');
    table.integer('death_year');
    table.string('website');
    table.timestamp('created_at').notNullable().defaultTo(db.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(db.fn.now());
  });

  await db.schema.createTable('books', (table) => {
    table.increments('id').primary();
    table.string('title', 300).notNullable();
    table.string('isbn', 13).unique();
    table.integer('author_id').notNullable().references('id').inTable('authors');
    table.integer('published_year');
    table.string('genre').notNullable();
    table.text('description');
    table.integer('page_count');
    table.string('language', 10).notNullable().defaultTo('en');
    table.decimal('rating', 2, 1);
    table.string('read_status', 20).notNullable().defaultTo('unread');
    table.timestamp('date_added').notNullable().defaultTo(db.fn.now());
    table.timestamp('created_at').notNullable().defaultTo(db.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(db.fn.now());
  });

  await db.schema.createTable('collections', (table) => {
    table.increments('id').primary();
    table.string('name', 200).notNullable().unique();
    table.text('description');
    table.boolean('is_public').notNullable().defaultTo(false);
    table.timestamp('created_at').notNullable().defaultTo(db.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(db.fn.now());
  });

  await db.schema.createTable('collection_books', (table) => {
    table.integer('collection_id').notNullable().references('id').inTable('collections').onDelete('CASCADE');
    table.integer('book_id').notNullable().references('id').inTable('books').onDelete('CASCADE');
    table.integer('position').notNullable();
    table.primary(['collection_id', 'book_id']);
  });
}

export async function resetDb(db: Knex): Promise<void> {
  await db.raw('DELETE FROM collection_books');
  await db.raw('DELETE FROM collections');
  await db.raw('DELETE FROM books');
  await db.raw('DELETE FROM authors');
}
