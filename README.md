# String Analyzer Service

Small Express + MongoDB microservice that analyzes strings, computes properties and persists them. The service exposes endpoints to create, list, query (including a natural-language-like filter), fetch and delete string records. Documents use the sha256(value) as the document `_id` to enforce uniqueness.

---

## Table of contents

- Quick start
- Environment
- Run
- Endpoints (with payloads & examples)
- Stored document shape
- Natural-language filter parsing rules
- Project structure / files of interest
- Notes, gotchas & troubleshooting
- Recommendations

---

## Documentation

- Live demo / hosted docs: https://cleve-keem.github.io/StringAnalzerSystem-Backend/
- Local documentation: `index.html` (included in repo)

## Requirements

- Node.js v22+ (recommended: latest LTS)
- npm

## Quick start

1. Install dependencies
   ```
   npm install
   ```
2. Create a `.env` file at project root (see Environment below).
3. Start service
   ```
   npm run dev   # if you have nodemon
   npm start
   # or
   node server.js
   ```

Server listens on `PORT` env var (default `5000`).

---

## Environment

Required environment variables (example):

```
PORT=5000
DATABASE_URL=mongodb+srv://<user>:<pass>@cluster.mongodb.net/<db>?retryWrites=true&w=majority
DATABASE_NAME=StringAnalyzerService
```

The repo includes an example `.env` file pointing to an Atlas cluster; you can use a local MongoDB URL instead.

---

## Endpoints (base path = /strings)

All endpoints are mounted at `/strings`. There's also a simple root GET endpoint (`/`) in `server.js` that returns a basic "service is up" message.

1. POST /strings

   - Description: Create / analyze and store a string.
   - Request body (JSON):
     ```json
     {
       "value": "your string here"
     }
     ```
   - Validation:
     - Missing `value` → 400 { error: ... }
     - `value` not a string → 422 { error: ... }
   - Example:
     ```bash
     curl -X POST http://localhost:5000/strings \
       -H "Content-Type: application/json" \
       -d '{"value":"racecar"}'
     ```
   - Success: 201 with stored document (see "Stored document shape").

2. GET /strings

   - Description: List stored strings. Supports optional filters via query string.
   - Query parameters (optional):
     - `is_palindrome` = true | false
     - `min_length` = number
     - `max_length` = number
     - `word_count` = number
     - `contains_character` = character or substring
   - Example:
     ```bash
     curl "http://localhost:5000/strings?min_length=5&contains_character=a"
     ```
   - Success: 200 with `{ data: [...], count: <n>, filters_applied: { ... } }`

3. GET /strings/filter-by-natural-language?query=...

   - Description: Accepts a human-like query string and attempts to parse it into filters (uses `utils/naturalLanguageFormatter.js`).
   - Query param:
     - `query` = url-encoded natural-language string
   - Example:
     ```bash
     curl "http://localhost:5000/strings/filter-by-natural-language?query=single%20word%20palindromic%20containing%20r"
     ```
   - Success: 200 with `{ data, count, interpreted_query: { original, parsed_filters } }`
   - Error: 400 if `query` missing or parser cannot interpret.

4. GET /strings/:string_value

   - Description: Fetch a stored string by its original string value.
   - Behavior: Server computes `sha256(value)` on the passed `:string_value` and looks up by `_id`.
   - Example:
     ```bash
     curl http://localhost:5000/strings/racecar
     ```
   - Responses:
     - 200 with document when found
     - 404 if not found

5. DELETE /strings/:string_value
   - Description: Delete a stored string by original value (server hashes to compute \_id).
   - Example:
     ```bash
     curl -X DELETE http://localhost:5000/strings/racecar
     ```
   - Success: 204 on success
   - 404 if not found

---

## Stored document shape (example)

When a string is stored the saved document looks like:

```json
{
  "_id": "<sha256(value)>",
  "value": "racecar",
  "properties": {
    "length": 7,
    "is_palindrome": true,
    "unquie_characters": 4, // note: typo in codebase (unquie_characters)
    "word_count": 1,
    "sha256_hash": "<sha256(value)>",
    "character_frequency_map": { "r": 2, "a": 2, "c": 2, "e": 1 }
  },
  "created_at": "2025-10-22T12:00:00.000Z"
}
```

Notes:

- The `_id` is set to the computed sha256 hash; this enforces uniqueness.
- The key `unquie_characters` contains a typo in the codebase. If you rename it, update `utils/computeProperties.js` and any consumers.

---

## Natural-language filter parsing (utils/naturalLanguageFormatter.js)

The NL parser looks for specific patterns in the provided `query` string:

- "single word" → sets `properties.word_count = 1`
- "palindromic" → sets `properties.is_palindrome = true`
- "longer than N" → sets `properties.length` to `$gte: N+1` (regex: `longer than (\d+)`)
- "containing <letter>" or "containing the letter <letter>" → sets a regex on `value` (`{ value: { $regex: "<letter>", $options: "i" } }`)
- "first vowel" → currently maps to contains "a" (simple rule)

Return structure from parser:

```js
{
  filters, parsed_filters;
}
```

- `filters` is suitable for Mongo queries.
- `parsed_filters` is a human readable map returned in API responses.

---

## Project structure (files of interest)

- server.js — entry, mounts routes, starts server
- routes/stringRoutes.js — route definitions
- controllers/stringControllers.js — request validation, controller logic
- services/stringService.js — business logic (save/get/getAll/remove)
- data/repository.js — MongoDB collection access and CRUD
- config/db.config.js — MongoDB connection (uses env vars)
- utils/helper.js — hashing (sha256) and small helpers (used by computeProperties)
- utils/computeProperties.js — computes length, palindrome, char counts, sha256_hash
- utils/naturalLanguageFormatter.js — NL parser
- index.html — local API documentation

---

## Implementation details & behaviours

- Validation:
  - POST `/strings` requires `"value"` in body and must be a string (400/422 on invalid).
- Unique constraint:
  - `_id` = `properties.sha256_hash` (sha256 of the original `value`). Duplicate POST attempts return a "String already exists" failure.
- Repository:
  - `data/repository.js` uses collection `StringAnalyzerServiceDB`.
  - `StoreOne`, `findStringData`, `getAllStringData`, `remoteStringData` are available.
- Deletion:
  - `remoteStringData` invokes `deleteOne` and returns `{ status: "success", ... }`. Controller returns 204 on success.
- Logging:
  - `config/db.config.js` logs DB connection success or error.
  - Controllers and service methods log errors to console.

---

## Troubleshooting

- MongoDB connection failures:
  - Ensure `DATABASE_URL` and `DATABASE_NAME` are correct in `.env`.
  - For local testing, set `DATABASE_URL=mongodb://127.0.0.1:27017/<db>` and ensure Mongo is running.
- Duplicate strings:
  - Because `_id` is sha256(value), posting the same string again will be rejected by the service logic.
- Natural-language parser limitations:
  - Parser is rudimentary and only supports a few patterns. Complex human phrases may not be parsed; the endpoint returns 400 when it cannot interpret the query.

---

## Tests & improvements (recommendations)

- Add automated tests:
  - Unit tests for `utils/computeProperties.js` and `utils/naturalLanguageFormatter.js`.
  - Integration tests for API routes using Jest + Supertest.
- Improve NL parsing:
  - Consider a more robust parsing approach (e.g., small DSL or NLP library) or clearer query parameters.
- Return accurate HTTP codes:
  - When external dependencies fail (e.g., DB or third-party API), return appropriate 5xx codes instead of always 200.
- Security:
  - Lock down CORS in production.
  - Do not commit real DB credentials; use secrets management for production.

---

## Example usage (summary)

Create a string:

```bash
curl -X POST http://localhost:5000/strings \
  -H "Content-Type: application/json" \
  -d '{"value":"racecar"}'
```

Get strings with filters:

```bash
curl "http://localhost:5000/strings?is_palindrome=true&min_length=5"
```

Natural-language query:

```bash
curl "http://localhost:5000/strings/filter-by-natural-language?query=single%20word%20palindromic%20containing%20r"
```

Fetch one:

```bash
curl http://localhost:5000/strings/racecar
```

Delete:

```bash
curl -X DELETE http://localhost:5000/strings/racecar
```

---

## Author

Hakeem Bello

---

If you want, I can:

- add example Jest + Supertest tests,
- fix the `unquie_characters` typo across the codebase,
- or update the NL parser to support more phrases.// filepath: c:\Users\Hackhim\Desktop\Programming\Backend\HNG-Backend\StringAnalyzerService\README.md

# String Analyzer Service

Small Express + MongoDB microservice that analyzes strings, computes properties and persists them. The service exposes endpoints to create, list, query (including a natural-language-like filter), fetch and delete string records. Documents use the sha256(value) as the document `_id` to enforce uniqueness.

---

## Table of contents

- Quick start
- Environment
- Run
- Endpoints (with payloads & examples)
- Stored document shape
- Natural-language filter parsing rules
- Project structure / files of interest
- Notes, gotchas & troubleshooting
- Recommendations

---

## Quick start

1. Install dependencies
   ```
   npm install
   ```
2. Create a `.env` file at project root (see Environment below).
3. Start service
   ```
   npm run dev   # if you have nodemon
   npm start
   # or
   node server.js
   ```

Server listens on `PORT` env var (default `5000`).

---

## Environment

Required environment variables (example):

```
PORT=5000
DATABASE_URL=mongodb+srv://<user>:<pass>@cluster.mongodb.net/<db>?retryWrites=true&w=majority
DATABASE_NAME=StringAnalyzerService
```

The repo includes an example `.env` file pointing to an Atlas cluster; you can use a local MongoDB URL instead.

---

## Endpoints (base path = /strings)

All endpoints are mounted at `/strings`. There's also a simple root GET endpoint (`/`) in `server.js` that returns a basic "service is up" message.

1. POST /strings

   - Description: Create / analyze and store a string.
   - Request body (JSON):
     ```json
     {
       "value": "your string here"
     }
     ```
   - Validation:
     - Missing `value` → 400 { error: ... }
     - `value` not a string → 422 { error: ... }
   - Example:
     ```bash
     curl -X POST http://localhost:5000/strings \
       -H "Content-Type: application/json" \
       -d '{"value":"racecar"}'
     ```
   - Success: 201 with stored document (see "Stored document shape").

2. GET /strings

   - Description: List stored strings. Supports optional filters via query string.
   - Query parameters (optional):
     - `is_palindrome` = true | false
     - `min_length` = number
     - `max_length` = number
     - `word_count` = number
     - `contains_character` = character or substring
   - Example:
     ```bash
     curl "http://localhost:5000/strings?min_length=5&contains_character=a"
     ```
   - Success: 200 with `{ data: [...], count: <n>, filters_applied: { ... } }`

3. GET /strings/filter-by-natural-language?query=...

   - Description: Accepts a human-like query string and attempts to parse it into filters (uses `utils/naturalLanguageFormatter.js`).
   - Query param:
     - `query` = url-encoded natural-language string
   - Example:
     ```bash
     curl "http://localhost:5000/strings/filter-by-natural-language?query=single%20word%20palindromic%20containing%20r"
     ```
   - Success: 200 with `{ data, count, interpreted_query: { original, parsed_filters } }`
   - Error: 400 if `query` missing or parser cannot interpret.

4. GET /strings/:string_value

   - Description: Fetch a stored string by its original string value.
   - Behavior: Server computes `sha256(value)` on the passed `:string_value` and looks up by `_id`.
   - Example:
     ```bash
     curl http://localhost:5000/strings/racecar
     ```
   - Responses:
     - 200 with document when found
     - 404 if not found

5. DELETE /strings/:string_value
   - Description: Delete a stored string by original value (server hashes to compute \_id).
   - Example:
     ```bash
     curl -X DELETE http://localhost:5000/strings/racecar
     ```
   - Success: 204 on success
   - 404 if not found

---

## Stored document shape (example)

When a string is stored the saved document looks like:

```json
{
  "_id": "<sha256(value)>",
  "value": "racecar",
  "properties": {
    "length": 7,
    "is_palindrome": true,
    "unquie_characters": 4, // note: typo in codebase (unquie_characters)
    "word_count": 1,
    "sha256_hash": "<sha256(value)>",
    "character_frequency_map": { "r": 2, "a": 2, "c": 2, "e": 1 }
  },
  "created_at": "2025-10-22T12:00:00.000Z"
}
```

Notes:

- The `_id` is set to the computed sha256 hash; this enforces uniqueness.
- The key `unquie_characters` contains a typo in the codebase. If you rename it, update `utils/computeProperties.js` and any consumers.

---

## Natural-language filter parsing (utils/naturalLanguageFormatter.js)

The NL parser looks for specific patterns in the provided `query` string:

- "single word" → sets `properties.word_count = 1`
- "palindromic" → sets `properties.is_palindrome = true`
- "longer than N" → sets `properties.length` to `$gte: N+1` (regex: `longer than (\d+)`)
- "containing <letter>" or "containing the letter <letter>" → sets a regex on `value` (`{ value: { $regex: "<letter>", $options: "i" } }`)
- "first vowel" → currently maps to contains "a" (simple rule)

Return structure from parser:

```js
{
  filters, parsed_filters;
}
```

- `filters` is suitable for Mongo queries.
- `parsed_filters` is a human readable map returned in API responses.

---

## Project structure (files of interest)

- server.js — entry, mounts routes, starts server
- routes/stringRoutes.js — route definitions
- controllers/stringControllers.js — request validation, controller logic
- services/stringService.js — business logic (save/get/getAll/remove)
- data/repository.js — MongoDB collection access and CRUD
- config/db.config.js — MongoDB connection (uses env vars)
- utils/helper.js — hashing (sha256) and small helpers (used by computeProperties)
- utils/computeProperties.js — computes length, palindrome, char counts, sha256_hash
- utils/naturalLanguageFormatter.js — NL parser
- index.html — local API documentation

---

## Implementation details & behaviours

- Validation:
  - POST `/strings` requires `"value"` in body and must be a string (400/422 on invalid).
- Unique constraint:
  - `_id` = `properties.sha256_hash` (sha256 of the original `value`). Duplicate POST attempts return a "String already exists" failure.
- Repository:
  - `data/repository.js` uses collection `StringAnalyzerServiceDB`.
  - `StoreOne`, `findStringData`, `getAllStringData`, `remoteStringData` are available.
- Deletion:
  - `remoteStringData` invokes `deleteOne` and returns `{ status: "success", ... }`. Controller returns 204 on success.
- Logging:
  - `config/db.config.js` logs DB connection success or error.
  - Controllers and service methods log errors to console.

---

## Troubleshooting

- MongoDB connection failures:
  - Ensure `DATABASE_URL` and `DATABASE_NAME` are correct in `.env`.
  - For local testing, set `DATABASE_URL=mongodb://127.0.0.1:27017/<db>` and ensure Mongo is running.
- Duplicate strings:
  - Because `_id` is sha256(value), posting the same string again will be rejected by the service logic.
- Natural-language parser limitations:
  - Parser is rudimentary and only supports a few patterns. Complex human phrases may not be parsed; the endpoint returns 400 when it cannot interpret the query.

---

## Tests & improvements (recommendations)

- Add automated tests:
  - Unit tests for `utils/computeProperties.js` and `utils/naturalLanguageFormatter.js`.
  - Integration tests for API routes using Jest + Supertest.
- Improve NL parsing:
  - Consider a more robust parsing approach (e.g., small DSL or NLP library) or clearer query parameters.
- Return accurate HTTP codes:
  - When external dependencies fail (e.g., DB or third-party API), return appropriate 5xx codes instead of always 200.
- Security:
  - Lock down CORS in production.
  - Do not commit real DB credentials; use secrets management for production.

---

## Example usage (summary)

Create a string:

```bash
curl -X POST http://localhost:5000/strings \
  -H "Content-Type: application/json" \
  -d '{"value":"racecar"}'
```

Get strings with filters:

```bash
curl "http://localhost:5000/strings?is_palindrome=true&min_length=5"
```

Natural-language query:

```bash
curl "http://localhost:5000/strings/filter-by-natural-language?query=single%20word%20palindromic%20containing%20r"
```

Fetch one:

```bash
curl http://localhost:5000/strings/racecar
```

Delete:

```bash
curl -X DELETE http://localhost:5000/strings/racecar
```

## Author

Hakeem Bello
