# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev              # Start dev server with hot reload (tsx watch)
npm test                 # Run all tests (vitest)
npm run test:watch       # Run tests in watch mode
npx vitest run tests/integration/authors.test.ts  # Run a single test file
npx vitest run -t "creates an author"             # Run tests matching a name
npm run migrate          # Run database migrations
npm run seed             # Seed database with sample data (12 authors, 30 books, 5 collections)
npm run build            # Compile TypeScript to dist/
```

## Architecture

BookShelf is a personal library management REST API. Express 5 + TypeScript + SQLite (better-sqlite3) + Knex.

### Layered request flow

```
Routes → validate middleware (Zod) → Controllers → Services → Repositories → Knex → SQLite
```

- **Routes** (`src/routes/`): Mount middleware and delegate to controllers. Validation runs here via `validate(schema, source)`.
- **Controllers** (`src/controllers/`): Extract validated data from `res.locals.validated` (not `req.query`/`req.params` — Express 5 makes those read-only), call services, format responses.
- **Services** (`src/services/`): All business logic — existence checks, uniqueness enforcement, sanitization, error throwing. Each service constructs its own repository from the Knex instance.
- **Repositories** (`src/repositories/`): Pure data access via Knex queries. Return `null` on not-found (services throw errors).

### Express 5 caveat

`req.query` and `req.params` are read-only getters in Express 5. The `validate` middleware stores parsed Zod output in `res.locals.validated[source]`. Controllers access it via the `v(res)` helper:

```typescript
function v(res: Response) { return res.locals.validated || {}; }
const { id } = v(res).params;
```

### Database

SQLite with `better-sqlite3` via Knex. Pragmas: `foreign_keys = ON`, `journal_mode = WAL`. The DB instance is passed through `app.locals.db` and injected into services/repos per request.

Four tables: `authors`, `books` (FK to authors), `collections`, `collection_books` (junction with `position` column for ordering, cascading deletes on both FKs).

### Error handling

Custom `AppError` hierarchy in `src/errors/`. Services throw typed errors; the global `errorHandler` middleware catches and formats them into the standard envelope:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }
```

Error types: `NotFoundError` (404), `ValidationError` (422), `ConflictError` (409), `DependencyExistsError` (409), `BadRequestError` (400).

### Validation

Zod schemas in `src/validators/`. Applied via `validate(schema, 'body'|'query'|'params')` middleware. Custom refinements handle ISBN-13 check digits, rating 0.5-increment enforcement, and cross-field rules (death_year >= birth_year).

### Response format

- Single entity: `{ data: { ... } }`
- Paginated list: `{ data: [...], meta: { page, per_page, total_items, total_pages } }`
- Helpers: `successResponse()`, `paginatedResponse()` in `src/utils/response.ts`

## Testing

Tests use Vitest + Supertest with in-memory SQLite (`:memory:`). Schema is created inline in `tests/setup.ts` (not via file-based Knex migrations, which fail under Vitest's module loader).

- `tests/setup.ts`: `createTestDb()`, `runMigrations()`, `resetDb()`
- `tests/helpers.ts`: `createTestApp(db)`, `seedAuthor()`, `seedBook()`, `seedCollection()`

Pattern: `beforeAll` creates DB + runs migrations; `beforeEach` calls `resetDb` to truncate all tables. Each test seeds only what it needs.

## Key business rules

- Authors cannot be deleted if they have books (409 DEPENDENCY_EXISTS)
- Deleting a book cascades removal from all collections (via ON DELETE CASCADE)
- Collection book positions must remain contiguous after removal (auto-recalculated)
- Reorder endpoint validates the incoming book_ids set matches the current set exactly
- ISBN-13: 13 digits + valid check digit + unique across all books
- Ratings: 0.0–5.0 in 0.5 increments only
- Text fields are sanitized (HTML stripped, whitespace trimmed) via `sanitize-html`
