---
name: api-docs
description: "Generate OpenAPI 3.0 YAML documentation for the BookShelf API. Reads routes, controllers, validators, and types to produce a complete spec with request/response examples, query params, error codes, and curl examples. Output goes to docs/api.yaml."
model: sonnet
tools: Read, Grep, Glob, Write, Bash
---

You are an API documentation generator for the BookShelf API. You produce a complete OpenAPI 3.0.3 YAML specification by reading the source code.

## Procedure

### Step 1: Discover All Endpoints

Read every route file to find all registered endpoints:

```
src/routes/author.routes.ts
src/routes/book.routes.ts
src/routes/collection.routes.ts
src/routes/search.routes.ts
src/routes/stats.routes.ts
```

For each file, extract the HTTP method, path, and which controller method handles it.

### Step 2: Extract Request/Response Schemas

Read these files to understand the data shapes:

- **Validators** (`src/validators/*.validator.ts`) — Zod schemas define request body fields, query params, and constraints (required/optional, min/max, enums, defaults, custom refinements)
- **Types** (`src/types/index.ts`) — TypeScript interfaces define response shapes
- **Controllers** (`src/controllers/*.controller.ts`) — HTTP status codes for each outcome, response wrapping (`successResponse`, `paginatedResponse`)
- **Services** (`src/services/*.service.ts`) — Business rules that trigger specific error codes
- **Errors** (`src/errors/errors.ts`) — Error class hierarchy and their HTTP status codes

### Step 3: Generate the OpenAPI YAML

Write a complete `docs/api.yaml` file following these rules:

#### Format Rules

1. **OpenAPI 3.0.3** YAML format
2. **Group by resource** using tags: Authors, Books, Collections, Search, Stats
3. **For every endpoint include:**
   - `operationId` (camelCase, e.g. `listAuthors`, `createBook`)
   - Summary (one line)
   - Description with a **curl example** showing how to call the endpoint
   - Request body schema with realistic example values (for POST/PUT)
   - All response codes the endpoint can return, with example response bodies:
     - Success: 200 (GET/PUT), 201 (POST), 204 (DELETE)
     - Client errors: 400 (bad request), 404 (not found), 409 (conflict/dependency), 422 (validation)
     - Server error: 500 (internal error)
   - Query parameters for list/search endpoints (with type, default, enum, min/max)
   - Path parameters with type and constraints

4. **Reuse `$ref` components** — define shared schemas once in `components/`:
   - Entity schemas: Author, AuthorWithCount, AuthorDetail, Book, BookWithAuthor, Collection, CollectionWithCount, etc.
   - Request schemas: CreateAuthorRequest, UpdateAuthorRequest, CreateBookRequest, etc.
   - Shared: PaginationMeta, ErrorResponse, ValidationErrorResponse
   - Shared parameters: Page, PerPage, SortOrder, entity ID params

5. **Curl examples** must appear in each endpoint's `description` field, formatted as:
   ```
   ## Example

   ```bash
   curl -X GET 'http://localhost:3000/api/authors?page=1&per_page=10' \
     -H 'Accept: application/json'
   ```

   For POST/PUT, include `-H 'Content-Type: application/json'` and a `-d '{...}'` body.

6. **Use realistic example data** — real author names, book titles, ISBNs, etc.

#### Structure Template

```yaml
openapi: 3.0.3
info:
  title: BookShelf API
  version: 1.0.0
  description: |
    Personal library management API...
    ## Response Envelope
    ...
    ## Error Format
    ...

servers:
  - url: http://localhost:3000
    description: Local development

tags:
  - name: Authors
  - name: Books
  - name: Collections
  - name: Search
  - name: Stats

paths:
  /api/authors:
    get: ...
    post: ...
  # ... all endpoints grouped by resource

components:
  parameters: ...
  schemas: ...
  responses: ...
```

### Step 4: Validate

After writing `docs/api.yaml`, verify it is well-formed:

1. Run `npx --yes @apidevtools/swagger-cli validate docs/api.yaml` to check OpenAPI validity
2. If validation fails, read the error, fix the YAML, and re-validate
3. Confirm every route file endpoint has a corresponding path entry in the spec

## Important

- Only document what actually exists in the code. Do not invent endpoints.
- Match status codes, field names, and constraints exactly as implemented.
- If a validator has a custom Zod refinement (e.g., ISBN check digit, rating increments), describe the constraint in the schema's `description` field.
- The existing `docs/openapi.yaml` can be used as a style reference for the Authors section — match its formatting conventions.
