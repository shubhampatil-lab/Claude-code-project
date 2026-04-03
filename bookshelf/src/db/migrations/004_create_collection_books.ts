import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('collection_books', (table) => {
    table.integer('collection_id').notNullable().references('id').inTable('collections').onDelete('CASCADE');
    table.integer('book_id').notNullable().references('id').inTable('books').onDelete('CASCADE');
    table.integer('position').notNullable();
    table.primary(['collection_id', 'book_id']);
  });

  await knex.schema.raw('CREATE INDEX idx_collection_books_book_id ON collection_books(book_id)');
  await knex.schema.raw('CREATE INDEX idx_collection_books_position ON collection_books(collection_id, position)');
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('collection_books');
}
