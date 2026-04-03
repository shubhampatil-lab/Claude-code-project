import knexLib from 'knex';
import { config } from './index.js';

export function createDb(filename?: string) {
  const db = knexLib({
    client: 'better-sqlite3',
    connection: {
      filename: filename || config.dbPath,
    },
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

export const db = createDb();
