import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('books', (table) => {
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
    table.timestamp('date_added').notNullable().defaultTo(knex.fn.now());
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.raw('CREATE INDEX idx_books_author_id ON books(author_id)');
  await knex.schema.raw('CREATE INDEX idx_books_genre ON books(genre)');
  await knex.schema.raw('CREATE INDEX idx_books_read_status ON books(read_status)');
  await knex.schema.raw('CREATE INDEX idx_books_published_year ON books(published_year)');
  await knex.schema.raw('CREATE INDEX idx_books_rating ON books(rating)');
  await knex.schema.raw('CREATE INDEX idx_books_title ON books(title)');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('books');
}
