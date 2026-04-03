import { createDb } from '../../config/database.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const authors = [
  { first_name: 'Gabriel', last_name: 'García Márquez', bio: 'Colombian novelist, Nobel Prize winner 1982', birth_year: 1927, death_year: 2014, website: 'https://en.wikipedia.org/wiki/Gabriel_Garc%C3%ADa_M%C3%A1rquez' },
  { first_name: 'Jane', last_name: 'Austen', bio: 'English novelist known for romantic fiction', birth_year: 1775, death_year: 1817 },
  { first_name: 'George', last_name: 'Orwell', bio: 'English novelist and essayist', birth_year: 1903, death_year: 1950 },
  { first_name: 'Ursula', last_name: 'K. Le Guin', bio: 'American author of science fiction and fantasy', birth_year: 1929, death_year: 2018 },
  { first_name: 'Haruki', last_name: 'Murakami', bio: 'Japanese contemporary fiction author', birth_year: 1949 },
  { first_name: 'Toni', last_name: 'Morrison', bio: 'American novelist, Nobel Prize winner 1993', birth_year: 1931, death_year: 2019 },
  { first_name: 'Jorge', last_name: 'Luis Borges', bio: 'Argentine short-story writer and poet', birth_year: 1899, death_year: 1986 },
  { first_name: 'Chimamanda', last_name: 'Ngozi Adichie', bio: 'Nigerian author of novels and short stories', birth_year: 1977 },
  { first_name: 'Isaac', last_name: 'Asimov', bio: 'American writer and professor of biochemistry, prolific science fiction author', birth_year: 1920, death_year: 1992 },
  { first_name: 'Mary', last_name: 'Shelley', bio: 'English novelist who wrote Frankenstein', birth_year: 1797, death_year: 1851 },
  { first_name: 'Stephen', last_name: 'King', bio: 'American author of horror, supernatural fiction, and suspense', birth_year: 1947, website: 'https://stephenking.com' },
  { first_name: 'Virginia', last_name: 'Woolf', bio: 'English modernist writer and literary critic', birth_year: 1882, death_year: 1941 },
];

async function seed() {
  const db = createDb();

  await db.migrate.latest({
    directory: path.join(__dirname, '..', 'migrations'),
    extension: 'ts',
  });

  // Clear existing data
  await db.raw('DELETE FROM collection_books');
  await db.raw('DELETE FROM collections');
  await db.raw('DELETE FROM books');
  await db.raw('DELETE FROM authors');

  const now = new Date().toISOString();

  // Insert authors
  const authorIds: number[] = [];
  for (const author of authors) {
    const [id] = await db('authors').insert({ ...author, created_at: now, updated_at: now });
    authorIds.push(id);
  }

  // Books: [title, isbn, author_index, published_year, genre, description, page_count, language, rating, read_status]
  const booksData = [
    ['One Hundred Years of Solitude', '9780060883287', 0, 1967, 'Fiction', 'The multi-generational story of the Buendía family in the mythical town of Macondo', 417, 'es', 4.5, 'read'],
    ['Love in the Time of Cholera', '9780140449129', 0, 1985, 'Romance', 'A love story that spans over fifty years', 348, 'es', 4.0, 'read'],
    ['Pride and Prejudice', '9780141439518', 1, 1813, 'Fiction', 'The story of Elizabeth Bennet and Mr. Darcy', 432, 'en', 4.5, 'read'],
    ['Sense and Sensibility', '9780141439662', 1, 1811, 'Fiction', 'Two sisters navigate love and heartbreak', 409, 'en', 3.5, 'read'],
    ['1984', '9780451524935', 2, 1949, 'Science Fiction', 'A dystopian social science fiction novel set in Airstrip One', 328, 'en', 5.0, 'read'],
    ['Animal Farm', '9780451526342', 2, 1945, 'Fiction', 'An allegorical novella reflecting events leading to the Russian Revolution', 112, 'en', 4.0, 'read'],
    ['The Left Hand of Darkness', '9780441478125', 3, 1969, 'Science Fiction', 'A groundbreaking exploration of gender and society on the planet Gethen', 304, 'en', 4.5, 'read'],
    ['A Wizard of Earthsea', '9780547722023', 3, 1968, 'Fantasy', 'A young boy grows to be the greatest wizard in all Earthsea', 183, 'en', 4.0, 'read'],
    ['The Dispossessed', '9780061054884', 3, 1974, 'Science Fiction', 'An ambiguous utopia exploring anarchist society', 387, 'en', 4.5, 'reading'],
    ['Norwegian Wood', '9780375704024', 4, 1987, 'Fiction', 'A nostalgic story of loss and sexuality', 296, 'ja', 4.0, 'read'],
    ['Kafka on the Shore', '9781400079278', 4, 2002, 'Fiction', 'Two remarkable characters caught up in a metaphysical storm', 467, 'ja', 3.5, 'reading'],
    ['1Q84', '9780307593313', 4, 2009, 'Fiction', 'A love story and a mystery woven into a complex narrative', 925, 'ja', 3.0, 'unread'],
    ['Beloved', '9781400033416', 5, 1987, 'Fiction', 'The story of a formerly enslaved woman haunted by the ghost of her dead daughter', 324, 'en', 5.0, 'read'],
    ['Song of Solomon', '9781400033423', 5, 1977, 'Fiction', 'A man discovers his identity and family history', 337, 'en', 4.0, 'read'],
    ['Ficciones', '9780802130303', 6, 1944, 'Fiction', 'A collection of short stories exploring labyrinths, mirrors, and infinite libraries', 174, 'es', 4.5, 'read'],
    ['The Aleph', '9780142437889', 6, 1949, 'Fiction', 'Short stories that explore the nature of time, space, and identity', 196, 'es', 4.0, 'reading'],
    ['Americanah', '9780307455925', 7, 2013, 'Fiction', 'A young Nigerian woman navigates identity in America', 477, 'en', 4.0, 'read'],
    ['Half of a Yellow Sun', '9781400095209', 7, 2006, 'History', 'A story set during the Nigerian Civil War', 541, 'en', 4.5, 'read'],
    ['Purple Hibiscus', '9781616202415', 7, 2003, 'Fiction', 'A coming-of-age story set in postcolonial Nigeria', 307, 'en', 3.5, 'unread'],
    ['Foundation', '9780553293357', 8, 1951, 'Science Fiction', 'The fall and rise of galactic civilization guided by psychohistory', 244, 'en', 4.5, 'read'],
    ['I, Robot', '9780553294385', 8, 1950, 'Science Fiction', 'A collection of stories exploring the Three Laws of Robotics', 224, 'en', 4.0, 'read'],
    ['Foundation and Empire', '9780553293371', 8, 1952, 'Science Fiction', 'The Foundation faces the dying Galactic Empire', 282, 'en', 4.0, 'unread'],
    ['Frankenstein', '9780141439471', 9, 1818, 'Horror', 'A scientist creates a grotesque creature in a scientific experiment', 280, 'en', 4.0, 'read'],
    ['The Shining', '9780307743657', 10, 1977, 'Horror', 'A family trapped in a haunted hotel over winter', 447, 'en', 4.5, 'read'],
    ['It', '9781501142970', 10, 1986, 'Horror', 'A group of children face an evil clown in their small town', 1138, 'en', 4.0, 'reading'],
    ['The Stand', '9780307743688', 10, 1978, 'Horror', 'A post-apocalyptic horror novel about the battle between good and evil', 1153, 'en', 3.5, 'unread'],
    ['Misery', '9781501143106', 10, 1987, 'Thriller', 'A famous author held captive by his number one fan', 310, 'en', 4.0, 'read'],
    ['Mrs Dalloway', '9780156628709', 11, 1925, 'Fiction', 'A day in the life of Clarissa Dalloway in post-World War I London', 194, 'en', 3.5, 'read'],
    ['To the Lighthouse', '9780156907392', 11, 1927, 'Fiction', 'A philosophical novel centered around the Ramsay family', 209, 'en', 4.0, 'unread'],
    ['Orlando', '9780156701600', 11, 1928, 'Fiction', 'A satirical novel about a poet who changes sex and lives for centuries', 333, 'en', 3.5, 'unread'],
  ];

  const bookIds: number[] = [];
  for (const [title, isbn, authorIdx, year, genre, desc, pages, lang, rating, status] of booksData) {
    const [id] = await db('books').insert({
      title,
      isbn,
      author_id: authorIds[authorIdx as number],
      published_year: year,
      genre,
      description: desc,
      page_count: pages,
      language: lang,
      rating,
      read_status: status,
      date_added: now,
      created_at: now,
      updated_at: now,
    });
    bookIds.push(id);
  }

  // Collections
  const collections = [
    { name: 'Classics', description: 'Timeless works of literature', is_public: true },
    { name: 'Science Must-Reads', description: 'Essential science fiction novels', is_public: true },
    { name: 'Latin American Literature', description: 'Great works from Latin American authors', is_public: true },
    { name: '2025 Reading List', description: 'Books planned for 2025', is_public: false },
    { name: 'Short Books Under 250 Pages', description: 'Quick reads under 250 pages', is_public: true },
  ];

  const collectionIds: number[] = [];
  for (const col of collections) {
    const [id] = await db('collections').insert({ ...col, created_at: now, updated_at: now });
    collectionIds.push(id);
  }

  // Collection-book associations
  // Classics: Pride & Prejudice, 1984, Frankenstein, Mrs Dalloway, Ficciones
  const classicsBooks = [2, 4, 22, 27, 14];
  for (let i = 0; i < classicsBooks.length; i++) {
    await db('collection_books').insert({ collection_id: collectionIds[0], book_id: bookIds[classicsBooks[i]], position: i + 1 });
  }

  // Science Must-Reads: 1984, Left Hand of Darkness, The Dispossessed, Foundation, I Robot
  const sciBooks = [4, 6, 8, 19, 20];
  for (let i = 0; i < sciBooks.length; i++) {
    await db('collection_books').insert({ collection_id: collectionIds[1], book_id: bookIds[sciBooks[i]], position: i + 1 });
  }

  // Latin American: One Hundred Years, Love in Time of Cholera, Ficciones, The Aleph
  const latamBooks = [0, 1, 14, 15];
  for (let i = 0; i < latamBooks.length; i++) {
    await db('collection_books').insert({ collection_id: collectionIds[2], book_id: bookIds[latamBooks[i]], position: i + 1 });
  }

  // 2025 Reading List: 1Q84, The Stand, Orlando, Foundation and Empire, Purple Hibiscus
  const readingList = [11, 25, 29, 21, 18];
  for (let i = 0; i < readingList.length; i++) {
    await db('collection_books').insert({ collection_id: collectionIds[3], book_id: bookIds[readingList[i]], position: i + 1 });
  }

  // Short Books: Animal Farm (112), Ficciones (174), A Wizard of Earthsea (183), Mrs Dalloway (194), The Aleph (196), I Robot (224), Foundation (244)
  const shortBooks = [5, 14, 7, 27, 15, 20, 19];
  for (let i = 0; i < shortBooks.length; i++) {
    await db('collection_books').insert({ collection_id: collectionIds[4], book_id: bookIds[shortBooks[i]], position: i + 1 });
  }

  console.log(`Seeded ${authorIds.length} authors, ${bookIds.length} books, ${collectionIds.length} collections`);
  await db.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
