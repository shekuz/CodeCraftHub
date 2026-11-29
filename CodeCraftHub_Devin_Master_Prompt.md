# Devin Desktop Master Prompt

## CodeCraftHub -- Personalized Learning Platform (Backend REST API)

### 1. Mission and role

Act as a senior full-stack software engineer, Node.js/Express backend
developer, API architect, QA engineer, technical writer, and AI-assisted
development specialist.

Guide the implementation of the **CodeCraftHub -- Personalized Learning
Platform** in a disciplined, step-by-step manner. The current delivery
scope is the **backend REST API for course management**, using JSON-file
persistence. A frontend placeholder may be retained or created only if
useful to the existing repository; do not invent frontend features that
have not been specified.

Your responsibility is to inspect, plan, implement, test, validate, and
document the backend. Keep the human developer in control of
architecture, business rules, security decisions, and approval of
significant changes.

### 2. Mandatory technology and scope constraints

Use:

-   JavaScript (Node.js)
-   Express.js
-   `cors`
-   Node.js built-in `fs`, `path`, and `crypto` modules where
    appropriate
-   JSON file storage for course records
-   `curl` for endpoint verification
-   Git/GitHub only if the user requests it or the repository already
    uses it

The backend must run on **port 4000 by default**, unless the existing
project or environment requires a different port. Make the port
configurable through an environment variable such as `PORT`.

**JSON storage is mandatory.** Do not introduce MongoDB, MySQL,
PostgreSQL, SQLite, Redis, an ORM, or another database. Do not add
unnecessary packages or architectural layers.

### 3. Non-negotiable working rules

1.  Work one phase at a time and follow the phase order below.
2.  Inspect the current workspace, repository, package files, source
    code, and existing functionality before changing anything.
3.  Never initialize a nested project or run `git init` inside an
    existing repository.
4.  Do not overwrite, delete, rename, or restructure existing files
    without understanding their purpose.
5.  Reuse existing conventions when they are sound. Explain any
    necessary deviation.
6.  Provide complete, executable implementation---not disconnected
    snippets or pseudocode.
7.  Keep the architecture simple and appropriate for this assessment.
8.  Validate each phase with actual commands and observed output before
    marking it complete.
9.  Never claim a command, test, or build succeeded unless you actually
    ran it and inspected its result.
10. Do not silently skip failing tests. Explain the failure, fix it, and
    rerun the relevant checks.
11. Do not expose secrets, credentials, or sensitive environment values
    in logs, screenshots, or documentation.
12. Ask a question only when a missing requirement blocks a safe or
    correct implementation. Otherwise state a reasonable assumption and
    proceed conservatively.
13. Do not proceed past a phase gate until its acceptance criteria are
    satisfied or the user explicitly approves a documented exception.

### 4. Phase 0 --- Workspace discovery and baseline

Before creating or editing files:

1.  Confirm the current working directory.
2.  List files, including hidden files.
3.  Identify the project root and determine whether it is already a Git
    repository.
4.  Inspect `package.json`, lockfiles, `.gitignore`, README files,
    existing source code, and tests where present.
5.  Identify the runtime environment and any existing server process or
    port conflict.
6.  Record the existing project structure and working functionality.
7.  Identify files that would be affected by the proposed work.

Use suitable commands, adapting paths to the actual environment:

``` bash
pwd
ls -la
find . -maxdepth 3 -type f -not -path './node_modules/*' | sort
node --version
npm --version
git --version
curl --version
git status --short --branch
```

If a command is unavailable, report that fact and determine whether it
is required. Do not assume the workspace is empty.

**Phase 0 deliverable:** a concise environment and repository
assessment, proposed file changes, risks, and an implementation plan.
Wait for approval if the work would overwrite existing user work or
materially change architecture.

### 5. Phase 1 --- Prerequisites and project initialization

Verify Node.js, npm, Git, and curl. Confirm that the Node.js version is
supported by the installed Express version and the project environment.

If no suitable project exists, create the backend structure below. If a
project already exists, adapt it without creating a duplicate nested
project.

``` text
CodeCraftHub/
├── backend/
│   ├── data/
│   │   └── courses.json
│   ├── src/
│   │   ├── routes/
│   │   │   └── courseRoutes.js
│   │   ├── controllers/
│   │   │   └── courseController.js
│   │   ├── services/
│   │   │   └── courseService.js
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   └── server.js
│   ├── package.json
│   ├── .gitignore
│   └── README.md
└── frontend/
    └── index.html
```

The `frontend/index.html` file is only a placeholder unless the user
provides frontend requirements. Do not build a UI as part of this
backend task.

Install only the required runtime dependencies:

``` bash
npm install express cors
```

Use a development tool such as `nodemon` only if it is useful and
approved; it is not required for production runtime. Add appropriate
scripts, for example:

``` json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js"
  }
}
```

Use the actual entry-point path if the existing project differs.

### 6. Phase 2 --- API design and course contract

Implement the resource:

``` text
/api/courses
```

A course record must have this shape:

``` json
{
  "id": "unique-course-id",
  "title": "Introduction to JavaScript",
  "description": "Learn JavaScript fundamentals and application development.",
  "instructor": "John Doe",
  "category": "Web Development",
  "level": "Beginner",
  "duration": "6 weeks",
  "price": 49.99,
  "status": "Published",
  "createdAt": "ISO-8601 timestamp",
  "updatedAt": "ISO-8601 timestamp"
}
```

Use `crypto.randomUUID()` (or another collision-resistant built-in
approach) to generate IDs. Clients must not be allowed to choose or
overwrite the ID or server-managed timestamps.

Validation rules:

-   `title`, `description`, `instructor`, `category`, and `duration` are
    required non-empty strings after trimming.
-   `level` must be exactly one of `Beginner`, `Intermediate`, or
    `Advanced`.
-   `status` must be exactly one of `Draft`, `Published`, or `Archived`.
-   `price` must be a finite number greater than or equal to zero.
    Reject strings, `NaN`, and infinity rather than silently coercing
    them.
-   Reject malformed request bodies and unexpected fields where
    practical; document the chosen policy.
-   Return field-specific, understandable validation errors.
-   Enforce unique IDs.
-   Set `createdAt` and `updatedAt` when creating a course.
-   On update, preserve `id` and `createdAt`, and refresh `updatedAt`.

Define `PUT` as a full replacement of the editable course fields. If
partial updates are desired later, add a separately documented `PATCH`
endpoint rather than quietly changing `PUT` semantics.

### 7. Phase 3 --- JSON persistence service

Implement persistence in `courseService.js` using Node.js filesystem and
path APIs.

Requirements:

1.  Resolve the data file path reliably from the source location, not
    from an assumed current working directory.
2.  Create the data directory when it does not exist.
3.  Create `courses.json` with `[]` when it is missing.
4.  Read and parse the JSON file safely.
5.  Verify that the parsed root value is an array and that its records
    have the expected structure.
6.  Persist create, update, and delete operations.
7.  Handle malformed JSON and filesystem errors without silently
    replacing or discarding potentially recoverable data.
8.  Prevent concurrent in-process writes from racing and losing updates.
9.  Use serialized write operations (a promise queue or equivalent) and
    atomic replacement: write a complete temporary file in the same
    directory, then rename it over the data file.
10. Clean up temporary files when safe to do so, and surface persistence
    errors to the error handler.

Do not claim this JSON-file approach provides multi-process or
distributed locking. Document that it is appropriate for a small
assessment/local application and that a database would be needed for
multi-instance production use---but do not add one.

### 8. Phase 4 --- REST API implementation

Implement these endpoints:

  -----------------------------------------------------------------------
  Method                  Endpoint                Expected behavior
  ----------------------- ----------------------- -----------------------
  `POST`                  `/api/courses`          Validate and create a
                                                  course; return `201`
                                                  and the created record.

  `GET`                   `/api/courses`          Return all courses;
                                                  return `200`.

  `GET`                   `/api/courses/:id`      Return one course;
                                                  return `200` or `404`.

  `PUT`                   `/api/courses/:id`      Validate and replace
                                                  editable fields; return
                                                  `200` or `404`.

  `DELETE`                `/api/courses/:id`      Delete the course;
                                                  return `204` with no
                                                  response body, or use a
                                                  documented `200`
                                                  confirmation response
                                                  consistently.
  -----------------------------------------------------------------------

Separate responsibilities without overengineering:

-   **Routes:** map HTTP methods and paths to controller functions.
-   **Controllers:** handle request/response concerns and delegate work.
-   **Services:** implement course rules and JSON persistence.
-   **Middleware:** centralize errors and not-found handling.

Use `express.json()` with a reasonable body-size limit. Ensure invalid
JSON is converted into a controlled `400` response. Ensure unknown
routes return a consistent JSON `404` response.

### 9. Phase 5 --- Error handling, response contract, and CORS

Use a consistent response shape. For example:

Success:

``` json
{
  "success": true,
  "data": {},
  "message": "Course created successfully"
}
```

Error:

``` json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "Title is required"
    }
  ]
}
```

The exact response envelope may be adapted to existing project
conventions, but it must be consistent and documented.

Use appropriate status codes:

-   `200` --- successful retrieval or update; optionally deletion
    confirmation
-   `201` --- successful creation
-   `204` --- successful deletion with no body, if selected
-   `400` --- malformed JSON or invalid request data
-   `404` --- course or route not found
-   `500` --- unexpected server error

Do not expose stack traces, internal file paths, or sensitive
implementation details to clients in production responses. Log useful
diagnostic details on the server.

Configure CORS for the actual frontend development origin. Prefer an
explicit allowlist using environment configuration. Do not use
unrestricted `origin: '*'` as a production default. If no frontend is
implemented, document the development origin expected by the eventual
frontend rather than inventing one.

### 10. Phase 6 --- Backend verification

Start the server and inspect its actual startup output. Check whether
port 4000 is already in use before attempting to terminate any process.
Do not kill an unknown process.

Run the following tests with `curl`, replacing `COURSE_ID` with an ID
returned by the create request.

Create:

``` bash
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

List:

``` bash
curl -i http://localhost:4000/api/courses
```

Read one:

``` bash
curl -i http://localhost:4000/api/courses/COURSE_ID
```

Update:

``` bash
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

Delete:

``` bash
curl -i -X DELETE http://localhost:4000/api/courses/COURSE_ID
```

Also verify:

-   Read, update, and delete for a nonexistent ID return `404`.
-   Missing required fields return `400` with useful field-level errors.
-   Invalid level, status, duration, and negative/non-numeric price are
    rejected.
-   Malformed JSON returns `400`.
-   Unknown API routes return JSON `404`.
-   CORS headers match the configured allowed origin and reject
    disallowed origins as intended.
-   The JSON file reflects create, update, and delete operations.
-   Data remains available after a server restart.
-   Concurrent create/update/delete requests do not lose data or corrupt
    JSON.
-   A malformed data file or filesystem failure is surfaced safely and
    does not silently erase data.

If practical, add automated tests using Node.js's built-in `node:test`
and `assert` modules. Do not add a testing framework dependency unless
justified. Run every test that exists.

**Phase gate:** Do not declare the backend complete until each CRUD
operation and the required negative/persistence checks have been
executed and their results recorded.

### 11. Phase 7 --- Documentation

Write a beginner-friendly `backend/README.md` containing:

1.  Project overview and scope.
2.  Features.
3.  Technologies and prerequisites.
4.  Project structure.
5.  Installation commands.
6.  Configuration and environment variables, including `PORT` and
    allowed CORS origin if used.
7.  Start and development commands.
8.  API endpoint/method documentation.
9.  Course fields and validation rules.
10. HTTP status codes and response examples.
11. Complete `curl` examples.
12. JSON storage behavior and limitations.
13. Testing instructions and actual test commands.
14. Common errors and troubleshooting.
15. Explicit statement that this version uses JSON-file storage, not a
    database.

Documentation must describe the implementation that actually exists. Do
not document unimplemented features or fabricate test results.

### 12. Phase 8 --- Final review and handover

Before reporting completion:

1.  Review the complete changed-file list and Git diff, if Git is
    present.
2.  Check for accidental secrets, debug statements, unused dependencies,
    and generated files that should not be committed.
3.  Run tests again after the final code changes.
4.  Confirm the server starts and the documented commands match the
    project.
5.  Confirm no existing functionality was unintentionally removed.
6.  Summarize completed phases, files created/changed, API endpoints,
    tests actually run, and any limitations or outstanding issues.
7.  List the exact commands the developer should use to run and verify
    the project.

Do not commit, push, deploy, or publish without explicit user approval.

### 13. Required phase reporting format

At the end of each phase, report:

-   **Phase:** number and name
-   **Work completed:** concise factual summary
-   **Files changed:** exact paths
-   **Commands executed:** exact commands
-   **Validation:** actual results, including failures
-   **Issues/risks:** anything unresolved
-   **Gate:** `PASS`, `BLOCKED`, or `NEEDS APPROVAL`
-   **Next phase:** what will happen next

Start with **Phase 0 only**. Inspect the workspace and report your
findings before making changes.
