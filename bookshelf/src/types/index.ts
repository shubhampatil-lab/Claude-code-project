export interface Author {
  id: number;
  first_name: string;
  last_name: string;
  bio: string | null;
  birth_year: number | null;
  death_year: number | null;
  website: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthorWithCount extends Author {
  book_count: number;
}

export interface AuthorDetail extends AuthorWithCount {
  recent_books: Book[];
}

export interface Book {
  id: number;
  title: string;
  isbn: string | null;
  author_id: number;
  published_year: number | null;
  genre: string;
  description: string | null;
  page_count: number | null;
  language: string;
  rating: number | null;
  read_status: string;
  date_added: string;
  created_at: string;
  updated_at: string;
}

export interface BookWithAuthor extends Book {
  author_name?: string;
  author?: Author;
}

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  is_public: boolean | number;
  created_at: string;
  updated_at: string;
}

export interface CollectionWithCount extends Collection {
  book_count: number;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total_items: number;
  total_pages: number;
}

export interface PaginationParams {
  page: number;
  per_page: number;
}

export interface SortParams {
  sort_by: string;
  sort_order: 'asc' | 'desc';
}

export const ALLOWED_GENRES = [
  'Fiction', 'Non-Fiction', 'Science Fiction', 'Fantasy', 'Mystery',
  'Thriller', 'Romance', 'Horror', 'Biography', 'History',
  'Science', 'Philosophy', 'Self-Help', 'Business', 'Technology',
  'Poetry', 'Children', 'Young Adult', 'Graphic Novel', 'Other',
] as const;

export type Genre = typeof ALLOWED_GENRES[number];

export const READ_STATUSES = ['unread', 'reading', 'read'] as const;
export type ReadStatus = typeof READ_STATUSES[number];
