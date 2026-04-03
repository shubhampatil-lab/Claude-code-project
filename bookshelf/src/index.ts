import { createApp } from './app.js';
import { db } from './config/database.js';
import { config } from './config/index.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function start() {
  await db.migrate.latest({
    directory: path.join(__dirname, 'db', 'migrations'),
    extension: 'ts',
  });
  console.log('Migrations applied.');

  const app = createApp(db);

  app.listen(config.port, () => {
    console.log(`BookShelf API running on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
