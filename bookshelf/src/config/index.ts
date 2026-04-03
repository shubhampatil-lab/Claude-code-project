export const config = {
  port: Number(process.env.PORT) || 3000,
  dbPath: process.env.DB_PATH || './data/bookshelf.db',
  env: process.env.NODE_ENV || 'development',
};
