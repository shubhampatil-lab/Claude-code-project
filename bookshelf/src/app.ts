import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import type { Knex } from 'knex';
import { routes } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { contentTypeCheck } from './middleware/contentType.js';

export function createApp(database: Knex) {
  const app = express();

  app.use(helmet());
  app.use(cors());

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(contentTypeCheck);
  app.use(express.json());

  app.locals.db = database;

  app.use(routes);
  app.use(errorHandler);

  return app;
}
