---
description: Build, validate, test, and document a Node.js and Express
  REST API using JSON-file persistence. Use when implementing
  CodeCraftHub course CRUD endpoints or a similarly scoped small Express
  API where a database is explicitly prohibited.
name: codecrafthub-json-api
---

# CodeCraftHub JSON REST API Skill

## Purpose

Use this skill to implement a small, maintainable Express REST API with
JSON-file persistence. The target example is CodeCraftHub course
management. Follow the user's stated requirements and the existing
repository conventions.

## Hard constraints

-   Use JavaScript, Node.js, Express, and `cors`.
-   Use a JSON file as the required persistence layer.
-   Use Node.js built-in `fs`, `path`, and `crypto` modules where
    appropriate.
-   Do not introduce a database, ORM, cache, or unnecessary dependency.
-   Do not create a nested project or reinitialize Git inside an
    existing repository.
-   Do not overwrite existing work before inspecting it.
-   Never claim a test passed unless it was actually executed and its
    result inspected.
-   Work phase by phase; stop at a phase gate when validation fails or
    approval is required.

## Default resource contract

Resource: `/api/courses`

Course fields:

-   `id`: server-generated unique identifier
-   `title`: required non-empty string
-   `description`: required non-empty string
-   `instructor`: required non-empty string
-   `category`: required non-empty string
-   `level`: `Beginner`, `Intermediate`, or `Advanced`
-   `duration`: required non-empty string
-   `price`: finite non-negative number
-   `status`: `Draft`, `Published`, or `Archived`
-   `createdAt`: server-generated ISO-8601 timestamp
-   `updatedAt`: server-generated ISO-8601 timestamp

Clients must not set `id`, `createdAt`, or `updatedAt`.

## Procedure

### 1. Inspect before editing

Run or adapt:

``` bash
pwd
ls -la
find . -maxdepth 3 -type f -not -path './node_modules/*' | sort
node --version
npm --version
git status --short --branch
```

Inspect `package.json`, lockfiles, `.gitignore`, README, source files,
and existing tests. Identify the project root, current architecture,
current entry point, and existing behavior. If the repository is already
initialized, preserve it.

Report the baseline and proposed changes before editing. Ask for
approval if a change risks overwriting user work or substantially
changing architecture.

### 2. Plan a minimal structure

If the project is new, use this simple structure:

``` text
backend/
├── data/
│   └── courses.json
├── src/
│   ├── routes/
│   │   └── courseRoutes.js
│   ├── controllers/
│   │   └── courseController.js
│   ├── services/
│   │   └── courseService.js
│   ├── middleware/
│   │   └── errorHandler.js
│   └── server.js
├── package.json
├── .gitignore
└── README.md
```

Adapt to an existing sound structure instead of duplicating it. Keep the
frontend out of scope unless the user explicitly provides frontend
requirements.

### 3. Initialize dependencies

Verify Node.js and npm. Install only:

``` bash
npm install express cors
```

Configure scripts appropriate to the actual entry point, for example:

``` json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js"
  }
}
```

Use port `4000` by default and read `process.env.PORT` so the port can
be configured.

### 4. Implement persistence safely

In the service layer:

1.  Resolve the JSON file path relative to the source/module location.
2.  Create the parent directory recursively.
3.  Create a missing file with `[]`.
4.  Parse the file and confirm the root is an array.
5.  Treat malformed JSON as a data-integrity error. Do not silently
    overwrite it with an empty array.
6.  Serialize writes within the Node process using a promise queue or
    equivalent.
7.  Write a complete temporary file in the same directory, then
    atomically rename it over the target file.
8.  Propagate read/write/rename errors to centralized error handling.
9.  Document that this does not provide cross-process/distributed
    locking and is not a substitute for a database in multi-instance
    production systems.

Use `crypto.randomUUID()` for IDs. Preserve `createdAt` during updates
and refresh `updatedAt`.

### 5. Implement CRUD routes

Implement:

  -----------------------------------------------------------------------
  Method                  Path                    Behavior
  ----------------------- ----------------------- -----------------------
  POST                    `/api/courses`          Validate, create,
                                                  return `201`

  GET                     `/api/courses`          List, return `200`

  GET                     `/api/courses/:id`      Retrieve one, or `404`

  PUT                     `/api/courses/:id`      Full replacement of
                                                  editable fields, or
                                                  `404`

  DELETE                  `/api/courses/:id`      Delete; return `204`
                                                  with no body or
                                                  documented `200`
  -----------------------------------------------------------------------

Keep route mapping, HTTP handling, business logic/persistence, and error
middleware separated, but avoid unnecessary abstractions.

### 6. Validate input and errors

-   Trim required strings and reject empty values.
-   Enforce the exact allowed `level` and `status` values.
-   Require `price` to be a finite number and `price >= 0`; do not
    silently coerce invalid values.
-   Reject malformed JSON with `400`.
-   Return useful field-level validation messages.
-   Return consistent JSON response envelopes.
-   Return JSON `404` for missing resources and unknown routes.
-   Return safe `500` responses without exposing stack traces, internal
    paths, or secrets.
-   Set a reasonable JSON body-size limit.

### 7. Configure CORS

Use an explicit configured origin/allowlist appropriate to the frontend.
Do not default to unrestricted wildcard access in production. If the
frontend is not implemented, document the expected development origin
rather than inventing a frontend.

### 8. Verify with real requests

Start the server and inspect its output. Check port conflicts before
stopping any process.

Use `curl` to exercise all CRUD routes and negative cases. Test:

-   Successful create/list/read/update/delete
-   Missing IDs
-   Missing required fields
-   Invalid enum values
-   Negative, non-numeric, and non-finite prices
-   Malformed JSON
-   Unknown routes
-   CORS allowed/disallowed origins
-   JSON file contents after each mutation
-   Persistence after restart
-   Concurrent mutations and file integrity

Use the actual ID returned by POST in subsequent requests. Add tests
using Node's built-in `node:test` and `assert` when practical without
introducing unnecessary dependencies.

Do not report success based on code inspection alone. Execute the tests
and capture their real outcomes.

### 9. Document and hand over

Update README with setup, commands, configuration, API contract,
validation, response examples, curl commands, test procedure, JSON
storage limitations, and troubleshooting. Ensure it matches the
implementation.

Review the final diff, changed files, secrets, dependencies, and test
results. Do not commit, push, or deploy without explicit user approval.

## Phase gates and reporting

At the end of each phase, report:

-   Phase and objective
-   Work completed
-   Exact files changed
-   Commands executed
-   Actual validation results
-   Outstanding issues and risks
-   Gate: `PASS`, `BLOCKED`, or `NEEDS APPROVAL`
-   Next phase

Do not proceed to the next phase if the current gate is blocked. Begin
with repository inspection only; do not create or modify files during
the initial inspection phase.

## Invocation

In Devin Desktop, invoke this skill by name when starting or continuing
the CodeCraftHub backend task. Pair it with the project-specific master
prompt for the complete requirements and acceptance criteria.
