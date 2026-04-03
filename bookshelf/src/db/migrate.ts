import { createDb } from '../config/database.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const db = createDb();
  await db.migrate.latest({
    directory: path.join(__dirname, 'migrations'),
    extension: 'ts',
  });
  console.log('Migrations completed.');
  await db.destroy();
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
