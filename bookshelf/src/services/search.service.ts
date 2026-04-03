import type { Knex } from 'knex';

export class SearchService {
  constructor(private db: Knex) {}

  async search(options: { q: string; type?: string; page: number; per_page: number }) {
    const { q, type, page, per_page } = options;
    const search = `%${q}%`;
    const offset = (page - 1) * per_page;

    const result: any = { books: [], authors: [], collections: [] };
    const counts: any = { books: 0, authors: 0, collections: 0 };

    if (!type || type === 'books') {
      const [{ count }] = await this.db('books')
        .where(function () {
          this.where('title', 'like', search)
            .orWhere('description', 'like', search)
            .orWhere('isbn', 'like', search);
        })
        .count('* as count');
      counts.books = Number(count);

      result.books = await this.db('books')
        .select('books.*')
        .select(this.db.raw("(SELECT first_name || ' ' || last_name FROM authors WHERE authors.id = books.author_id) as author_name"))
        .where(function () {
          this.where('books.title', 'like', search)
            .orWhere('books.description', 'like', search)
            .orWhere('books.isbn', 'like', search);
        })
        .limit(per_page)
        .offset(offset);
    }

    if (!type || type === 'authors') {
      const [{ count }] = await this.db('authors')
        .where(function () {
          this.where('first_name', 'like', search)
            .orWhere('last_name', 'like', search)
            .orWhere('bio', 'like', search);
        })
        .count('* as count');
      counts.authors = Number(count);

      result.authors = await this.db('authors')
        .select('authors.*')
        .select(this.db.raw('(SELECT COUNT(*) FROM books WHERE books.author_id = authors.id) as book_count'))
        .where(function () {
          this.where('authors.first_name', 'like', search)
            .orWhere('authors.last_name', 'like', search)
            .orWhere('authors.bio', 'like', search);
        })
        .limit(per_page)
        .offset(offset);
    }

    if (!type || type === 'collections') {
      const [{ count }] = await this.db('collections')
        .where(function () {
          this.where('name', 'like', search)
            .orWhere('description', 'like', search);
        })
        .count('* as count');
      counts.collections = Number(count);

      result.collections = await this.db('collections')
        .select('collections.*')
        .select(this.db.raw('(SELECT COUNT(*) FROM collection_books WHERE collection_books.collection_id = collections.id) as book_count'))
        .where(function () {
          this.where('collections.name', 'like', search)
            .orWhere('collections.description', 'like', search);
        })
        .limit(per_page)
        .offset(offset);
    }

    const total_results = counts.books + counts.authors + counts.collections;

    // If type is specified, only include that section
    if (type) {
      const filtered: any = {};
      filtered[type] = result[type];
      return {
        data: filtered,
        meta: { query: q, total_results: counts[type], counts: { [type]: counts[type] } },
      };
    }

    return {
      data: result,
      meta: { query: q, total_results, counts },
    };
  }
}
