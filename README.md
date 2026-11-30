# CodeCraftHub

CodeCraftHub is a course management application: a dependency-free vanilla
HTML/CSS/JavaScript frontend backed by a small Node.js + Express REST API
that persists courses to a JSON file. No database, no frontend framework,
no build step.

## Project structure

```text
CodeCraftHub/
├── backend/
│   ├── data/
│   │   └── courses.json          # JSON-file persistence (created automatically)
│   ├── src/
│   │   ├── controllers/
│   │   │   └── courseController.js   # HTTP handling, response envelopes
│   │   ├── middleware/
│   │   │   └── errorHandler.js       # async wrapper, 404, error mapping
│   │   ├── routes/
│   │   │   └── courseRoutes.js       # /api/courses route mapping
│   │   ├── services/
│   │   │   ├── courseService.js      # persistence, queueing, atomic writes
│   │   │   └── courseValidation.js   # strict input + record validation
│   │   └── server.js                 # Express app entry point
│   ├── test/
│   │   ├── courseApi.test.js
│   │   └── courseValidation.test.js
│   ├── package.json
│   └── README.md                     # Backend-specific documentation
├── frontend/
│   └── index.html                    # Complete SPA: HTML + CSS + ES module JS
└── README.md                         # This file
```

## Prerequisites

- Node.js `>= 20` and npm
- Any static file server for the frontend (`python -m http.server`,
  `npx serve`, VS Code Live Server, etc.)

## Installation

```bash
cd backend
npm install
```

The frontend has no dependencies — it is a single static file.

## Running the application

You need **two processes**: the API and a static server for the frontend.

### 1. Backend API

```bash
cd backend
npm start
```

Listens on `http://localhost:4000` by default. Optional environment
variables:

| Variable       | Default                  | Purpose                              |
| -------------- | ------------------------ | ------------------------------------ |
| `PORT`         | `4000`                   | API listen port                      |
| `CORS_ORIGIN`  | _(unset — CORS disabled)_ | Comma-separated exact browser origins allowed to call the API |

For the default frontend origin, start with:

```bash
# Linux/macOS
CORS_ORIGIN="http://localhost:3000" npm start

# Windows PowerShell
$env:CORS_ORIGIN = "http://localhost:3000"; npm start
```

`CORS_ORIGIN` must exactly match the origin the frontend is served from
(scheme + host + port, no trailing slash or path). Requests without an
`Origin` header (curl, server-to-server) are unaffected.

### 2. Frontend

```bash
cd frontend
python -m http.server 3000
# or: npx serve .
```

Open `http://localhost:3000` in a browser.

The frontend API base URL defaults to `http://localhost:4000` and can be
overridden without editing code:

- Query param: `http://localhost:3000/?api=http://localhost:5000`
- Persistent: `localStorage.setItem('codecrafthub.apiBase', 'http://localhost:5000')`

> **Note:** changing the API URL does not bypass CORS — the *page* origin
> must still be in the backend's `CORS_ORIGIN` list.

## API documentation

Base URL: `http://localhost:4000` — all endpoints under `/api/courses`.

| Method   | Endpoint              | Success | Description                    |
| -------- | --------------------- | ------- | ------------------------------ |
| `POST`   | `/api/courses`        | `201`   | Create a course                |
| `GET`    | `/api/courses`        | `200`   | List all courses (array)       |
| `GET`    | `/api/courses/:id`    | `200`   | Get one course                 |
| `PUT`    | `/api/courses/:id`    | `200`   | **Full replacement** of editable fields |
| `DELETE` | `/api/courses/:id`    | `204`   | Delete (empty body)            |

### Course object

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

### Request rules (POST and PUT)

- Required non-empty strings: `title`, `description`, `instructor`,
  `category`, `duration` (trimmed before storage)
- `level`: exactly `Beginner`, `Intermediate`, or `Advanced`
- `status`: exactly `Draft`, `Published`, or `Archived`
- `price`: finite number `>= 0` (send a JSON number, not a string)
- `id`, `createdAt`, `updatedAt` are server-managed — supplying them is a `400`
- Unknown fields are rejected with `400`
- `PUT` replaces **all** editable fields; it is not a partial update

### Response envelopes

Success:

```json
{ "success": true, "data": {}, "message": "Course created successfully" }
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "title is required" }]
}
```

### Status codes

`200` OK · `201` created · `204` deleted · `400` validation/malformed JSON ·
`404` course or route not found · `413` body > 100kb · `500` server/data error

### curl examples

```bash
# Create
curl -X POST http://localhost:4000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"title":"Intro to JS","description":"Learn JS.","instructor":"Jane",
       "category":"Web","level":"Beginner","duration":"6 weeks",
       "price":49.99,"status":"Published"}'

# List / get / update / delete
curl http://localhost:4000/api/courses
curl http://localhost:4000/api/courses/COURSE_ID
curl -X PUT http://localhost:4000/api/courses/COURSE_ID \
  -H "Content-Type: application/json" -d '{ ...all 8 fields... }'
curl -X DELETE http://localhost:4000/api/courses/COURSE_ID
```

## Architecture

**Backend** — layered Express app:

- `server.js` — app setup, CORS allowlist, 100kb JSON limit, route mounting
- `routes/` → `controllers/` → `services/` → `data/courses.json`
- Validation is strict and centralized; all writes are serialized through a
  promise queue and persisted via temp-file + atomic rename
- Malformed JSON data files produce a safe `500` — never silently overwritten

**Frontend** — single-file SPA (`frontend/index.html`, no build step):

- Vanilla ES module: config → API client (`fetch` + envelope handling,
  204-safe) → state store → validators → renderers → event wiring
- Dashboard with live statistics, full course table, search + category /
  difficulty / status filters (client-side), create/edit modal, detail
  modal, delete confirmation, toasts, skeleton loading and error states
- All rendering uses `textContent`/DOM APIs — no `innerHTML` with data
- API base overridable via `?api=` or `localStorage`

## Testing

### Backend (automated)

```bash
cd backend
node --test        # or: npm test
```

14 tests covering validation, full CRUD, persistence across restarts,
concurrent mutations, malformed data, and oversized bodies.

> On some Windows/Git Bash setups `npm test` fails with
> `'node' is not recognized` because the spawned shell lacks Node on PATH.
> Running `node --test` directly works around it.

### Frontend

No test framework — verified by browser-driven end-to-end testing
(create/edit/delete/search/filter/reload/API-down recovery) against the
live backend. Manual smoke checklist:

1. Start backend + frontend, open `http://localhost:3000`
2. Add a course → appears in table, stats, and `backend/data/courses.json`
3. Edit it → `updatedAt` changes, `createdAt` preserved
4. Search/filter → rows and counts update; Clear resets
5. Delete → confirm dialog → row removed, file updated
6. Reload page → data persists (server-side JSON)
7. Stop backend → error banner + retry; restart → Retry recovers

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `EADDRINUSE` / port busy | `PORT=5000 npm start` for backend; choose another port for the static server |
| Browser requests blocked (CORS) | Set `CORS_ORIGIN` to the exact frontend origin and restart the backend |
| "Cannot reach the CodeCraftHub API" toast | Backend not running, wrong port, or `?api=`/`localStorage` override pointing elsewhere |
| API returns `500` on reads | `backend/data/courses.json` is malformed — fix or delete the file (API will not overwrite it) |
| Form shows field errors | Check required fields, exact enum casing (`Beginner`, `Published`), and numeric `price` |
| `npm test` → `'node' is not recognized` | Run `node --test` directly; ensure Node ≥ 20 is on PATH |

## Limitations

- JSON-file storage is for local/assessment scale only — no multi-process
  locking, no pagination/filtering/sorting on the API (the frontend filters
  client-side)
- Full-file read/write per mutation — fine for small catalogs
- No authentication or authorization — do not expose publicly without adding it
