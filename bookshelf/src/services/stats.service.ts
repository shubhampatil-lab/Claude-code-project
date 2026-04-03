import type { Knex } from 'knex';

export class StatsService {
  constructor(private db: Knex) {}

  async getStats() {
    // Total counts
    const [{ total_books }] = await this.db('books').count('* as total_books');
    const [{ total_authors }] = await this.db('authors').count('* as total_authors');
    const [{ total_collections }] = await this.db('collections').count('* as total_collections');

    // Books by status
    const statusRows = await this.db('books')
      .select('read_status')
      .count('* as count')
      .groupBy('read_status');
    const books_by_status: any = { read: 0, reading: 0, unread: 0 };
    for (const row of statusRows) {
      books_by_status[row.read_status as string] = Number(row.count);
    }

    // Books by genre
    const books_by_genre = await this.db('books')
      .select('genre')
      .count('* as count')
      .groupBy('genre')
      .orderBy('count', 'desc');

    // Books by year (last 10 years)
    const currentYear = new Date().getFullYear();
    const books_by_year = await this.db('books')
      .select('published_year as year')
      .count('* as count')
      .whereNotNull('published_year')
      .where('published_year', '>=', currentYear - 9)
      .groupBy('published_year')
      .orderBy('published_year', 'desc');

    // Top authors (top 10)
    const top_authors = await this.db('books')
      .join('authors', 'books.author_id', 'authors.id')
      .select(
        'authors.id as author_id',
        this.db.raw("authors.first_name || ' ' || authors.last_name as author_name")
      )
      .count('books.id as book_count')
      .groupBy('authors.id')
      .orderBy('book_count', 'desc')
      .limit(10);

    // Average rating (exclude unrated)
    const [avgResult] = await this.db('books')
      .whereNotNull('rating')
      .avg('rating as avg');
    const average_rating = avgResult?.avg != null
      ? Math.round(Number(avgResult.avg) * 10) / 10
      : null;

    // Total and average pages
    const [pageResult] = await this.db('books')
      .whereNotNull('page_count')
      .sum('page_count as total')
      .count('* as count');
    const total_pages = Number(pageResult?.total ?? 0);
    const pageBookCount = Number(pageResult?.count ?? 0);
    const average_pages_per_book = pageBookCount > 0
      ? Math.round(total_pages / pageBookCount)
      : 0;

    // Language distribution
    const language_distribution = await this.db('books')
      .select('language')
      .count('* as count')
      .groupBy('language')
      .orderBy('count', 'desc');

    return {
      total_books: Number(total_books),
      total_authors: Number(total_authors),
      total_collections: Number(total_collections),
      books_by_status,
      books_by_genre: books_by_genre.map((r: any) => ({ genre: r.genre, count: Number(r.count) })),
      books_by_year: books_by_year.map((r: any) => ({ year: r.year, count: Number(r.count) })),
      top_authors: top_authors.map((r: any) => ({
        author_id: r.author_id,
        author_name: r.author_name,
        book_count: Number(r.book_count),
      })),
      average_rating,
      total_pages,
      average_pages_per_book,
      language_distribution: language_distribution.map((r: any) => ({
        language: r.language,
        count: Number(r.count),
      })),
    };
  }
}
