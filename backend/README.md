# CodeCraftHub Backend

CodeCraftHub backend is a small REST API for managing courses. It is built with Node.js, Express, and `cors`, and stores course records in a JSON file.

This project intentionally uses JSON-file persistence for a local/assessment-scale API. It does **not** use MongoDB, MySQL, PostgreSQL, SQLite, Redis, an ORM, or any other database.

## Features

- Create, list, read, update, and delete courses
- Server-generated IDs and timestamps
- Strict request validation with field-level errors
- Consistent JSON success/error responses
- JSON-file persistence with atomic writes
- Configurable port and CORS origin allowlist
- Automated tests using Node.js's built-in test runner

## Technology and prerequisites

- Node.js `>=20`
- npm
- Express `5.x`
- `cors`

Install dependencies from this directory:

```bash
cd backend
npm install
```

## Project structure

```text
backend/
├── data/
│   └── courses.json
├── src/
│   ├── controllers/
│   │   └── courseController.js
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── routes/
│   │   └── courseRoutes.js
│   ├── services/
│   │   ├── courseService.js
│   │   └── courseValidation.js
│   └── server.js
├── test/
│   ├── courseApi.test.js
│   └── courseValidation.test.js
├── .gitattributes
├── .gitignore
├── package.json
└── package-lock.json
```

## Configuration

### `PORT`

The API listens on port `4000` by default.

Set `PORT` to use a different port:

```bash
PORT=5000 npm start
```

PowerShell example:

```powershell
$env:PORT = "5000"
npm start
```

### `CORS_ORIGIN`

Browser cross-origin access is disabled unless `CORS_ORIGIN` is set.

Set it to a comma-separated list of exact allowed origins:

```bash
CORS_ORIGIN="http://localhost:3000,http://127.0.0.1:5500" npm start
```

PowerShell example:

```powershell
$env:CORS_ORIGIN = "http://localhost:3000"
npm start
```

Rules:

- Use exact origins such as `http://localhost:3000`.
- Do not include a trailing slash, path, or wildcard unless you intentionally want to allow all origins.
- Do not use `CORS_ORIGIN=*` in production.
- Requests without an `Origin` header, such as `curl` or server-to-server calls, are not blocked by CORS.

## Run the server

Start the API:

```bash
cd backend
npm start
```

Start with automatic restart during development:

```bash
npm run dev
```

Expected startup output:

```text
CodeCraftHub API listening on port 4000
```

Base URL:

```text
http://localhost:4000
```

## API endpoints

| Method   | Endpoint              | Description |
| -------- | --------------------- | ----------- |
| `POST`   | `/api/courses`        | Create a course |
| `GET`    | `/api/courses`        | List all courses |
| `GET`    | `/api/courses/:id`    | Get one course |
| `PUT`    | `/api/courses/:id`    | Replace editable course fields |
| `DELETE` | `/api/courses/:id`    | Delete a course |

## Course fields

```json
{
  "id": "server-generated-uuid",
  "title": "Introduction to JavaScript",
  "description": "Learn JavaScript fundamentals.",
  "instructor": "John Doe",
  "category": "Web Development",
  "level": "Beginner",
  "duration": "6 weeks",
  "price": 49.99,
  "status": "Published",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "updatedAt": "2026-01-01T00:00:00.000Z"
}
```

Validation rules:

- `title`, `description`, `instructor`, `category`, and `duration` are required non-empty strings.
- Required strings are trimmed before storage.
- `level` must be exactly `Beginner`, `Intermediate`, or `Advanced`.
- `status` must be exactly `Draft`, `Published`, or `Archived`.
- `price` must be a finite number greater than or equal to `0`.
- `id`, `createdAt`, and `updatedAt` are server-managed and cannot be supplied by clients.
- Unknown fields are rejected.
- `PUT` is a full replacement of editable fields; it is not a partial update.

## Response format

Successful responses use this shape:

```json
{
  "success": true,
  "data": {},
  "message": "Course created successfully"
}
```

Error responses use this shape:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "title is required"
    }
  ]
}
```

The `errors` array is present for validation failures and may be omitted for other errors.

## HTTP status codes

- `200` — successful list, read, or update
- `201` — successful create
- `204` — successful delete with no response body
- `400` — malformed JSON or invalid request data
- `404` — course or route not found
- `413` — request body exceeds the `100kb` JSON limit
- `500` — unexpected server or data-integrity error

## curl examples

Create a course:

```bash
curl -i -X POST http://localhost:4000/api/courses \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Introduction to JavaScript",
    "description": "Learn JavaScript fundamentals.",
    "instructor": "John Doe",
    "category": "Web Development",
    "level": "Beginner",
    "duration": "6 weeks",
    "price": 49.99,
    "status": "Published"
  }'
```

List courses:

```bash
curl -i http://localhost:4000/api/courses
```

Read one course:

```bash
curl -i http://localhost:4000/api/courses/COURSE_ID
```

Replace a course:

```bash
curl -i -X PUT http://localhost:4000/api/courses/COURSE_ID \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Advanced JavaScript",
    "description": "Explore advanced JavaScript concepts.",
    "instructor": "John Doe",
    "category": "Web Development",
    "level": "Advanced",
    "duration": "8 weeks",
    "price": 69.99,
    "status": "Published"
  }'
```

Delete a course:

```bash
curl -i -X DELETE http://localhost:4000/api/courses/COURSE_ID
```

Replace `COURSE_ID` with the `id` returned by the create request.

## JSON storage behavior

Course data is stored in:

```text
backend/data/courses.json
```

Behavior:

- The data directory is created automatically if missing.
- A missing `courses.json` file is created with `[]`.
- Reads require the root JSON value to be an array.
- Stored records must match the course contract.
- Malformed JSON or invalid records return a safe `500` response and are not silently overwritten.
- Writes are serialized within the Node.js process.
- Writes use a temporary file followed by an atomic rename in the same directory.
- Temporary files are cleaned up after writes.

Limitations:

- JSON-file storage is appropriate for this small local/assessment API only.
- It does not provide multi-process or distributed locking.
- It is not a substitute for a database in multi-instance production systems.
- Very large course collections may become slow because the full file is read and rewritten for mutations.

## Testing

Run the automated test suite from `backend`:

```bash
npm test
```

The suite uses Node.js's built-in `node:test` and `assert` modules. It covers validation, CRUD behavior, error responses, persistence across server instances, concurrent mutations, malformed data handling, and oversized request bodies.

If `npm` scripts cannot find `node`, verify that Node.js is installed and available on your `PATH`, then run the command from PowerShell or Command Prompt.

## Troubleshooting

### Port is already in use

The default port is `4000`. Start the server on another port:

```bash
PORT=5001 npm start
```

### Browser requests are blocked by CORS

Set `CORS_ORIGIN` to the exact frontend origin:

```powershell
$env:CORS_ORIGIN = "http://localhost:3000"
npm start
```

Restart the server after changing environment variables.

### API returns `500` for course data

Check `backend/data/courses.json`. It must contain a valid JSON array of course records. The API will not overwrite malformed data automatically.

### `npm test` cannot find `node`

Ensure Node.js `>=20` is installed and available on `PATH`. On Windows, run npm commands from PowerShell or Command Prompt after confirming:

```powershell
node --version
npm --version
```

## Scope note

This backend uses JSON-file storage, not a database. Do not treat it as production infrastructure for multi-instance deployments.
