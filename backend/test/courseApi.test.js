const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('fs/promises');
const path = require('path');
const app = require('../src/server');

const dataFilePath = path.resolve(__dirname, '..', 'data', 'courses.json');

let server;
let baseUrl;
let originalData;

function validPayload(overrides = {}) {
  return {
    title: 'Introduction to JavaScript',
    description: 'Learn JavaScript fundamentals.',
    instructor: 'John Doe',
    category: 'Web Development',
    level: 'Beginner',
    duration: '6 weeks',
    price: 49.99,
    status: 'Published',
    ...overrides
  };
}

async function apiRequest(method, requestPath, { body, headers = {} } = {}) {
  const requestHeaders = { ...headers };
  let requestBody;

  if (body !== undefined) {
    requestBody = typeof body === 'string' ? body : JSON.stringify(body);
    if (!Object.keys(requestHeaders).some((header) => header.toLowerCase() === 'content-type')) {
      requestHeaders['Content-Type'] = 'application/json';
    }
  }

  const response = await fetch(`${baseUrl}${requestPath}`, {
    method,
    headers: requestHeaders,
    body: requestBody
  });
  const text = await response.text();
  let json = null;

  if (text.length > 0) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }

  return { status: response.status, headers: response.headers, json, text };
}

async function closeServer(serverInstance) {
  if (typeof serverInstance.closeAllConnections === 'function') {
    serverInstance.closeAllConnections();
  }
  await new Promise((resolve, reject) => {
    serverInstance.close((error) => (error ? reject(error) : resolve()));
  });
}

before(async () => {
  originalData = await fs.readFile(dataFilePath, 'utf8');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await closeServer(server);
  }
  if (originalData !== undefined) {
    await fs.writeFile(dataFilePath, originalData, 'utf8');
  }
});

test('supports the full course CRUD lifecycle', async () => {
  const created = await apiRequest('POST', '/api/courses', { body: validPayload() });
  assert.equal(created.status, 201);
  assert.equal(created.json.success, true);
  assert.equal(created.json.message, 'Course created successfully');

  const course = created.json.data;
  assert.equal(typeof course.id, 'string');
  assert.ok(course.id.length > 0);
  assert.equal(course.createdAt, course.updatedAt);

  const list = await apiRequest('GET', '/api/courses');
  assert.equal(list.status, 200);
  assert.equal(list.json.success, true);
  assert.ok(list.json.data.some((item) => item.id === course.id));

  const fetched = await apiRequest('GET', `/api/courses/${course.id}`);
  assert.equal(fetched.status, 200);
  assert.deepEqual(fetched.json.data, course);

  const partialUpdate = await apiRequest('PUT', `/api/courses/${course.id}`, {
    body: { title: 'Partial update' }
  });
  assert.equal(partialUpdate.status, 400);
  assert.equal(partialUpdate.json.success, false);

  const updated = await apiRequest('PUT', `/api/courses/${course.id}`, {
    body: validPayload({ title: 'Advanced JavaScript', level: 'Advanced', price: 69.99 })
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.success, true);
  assert.equal(updated.json.data.id, course.id);
  assert.equal(updated.json.data.createdAt, course.createdAt);
  assert.equal(updated.json.data.title, 'Advanced JavaScript');
  assert.ok(Date.parse(updated.json.data.updatedAt) >= Date.parse(course.updatedAt));

  const deleted = await apiRequest('DELETE', `/api/courses/${course.id}`);
  assert.equal(deleted.status, 204);
  assert.equal(deleted.text, '');

  const missing = await apiRequest('GET', `/api/courses/${course.id}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.json.success, false);
  assert.equal(missing.json.message, 'Course not found');
});

test('rejects invalid create payloads with field errors', async () => {
  const invalidPayloads = [
    {},
    validPayload({ level: 'beginner' }),
    validPayload({ status: 'Live' }),
    validPayload({ price: -1 }),
    validPayload({ price: '49.99' }),
    validPayload({
      id: 'client-id',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      unexpected: true
    })
  ];

  for (const body of invalidPayloads) {
    const response = await apiRequest('POST', '/api/courses', { body });
    assert.equal(response.status, 400);
    assert.equal(response.json.success, false);
    assert.equal(response.json.message, 'Validation failed');
    assert.ok(Array.isArray(response.json.errors));
    assert.ok(response.json.errors.length > 0);
  }
});

test('returns controlled errors for malformed JSON, missing courses, and unknown routes', async () => {
  const malformed = await apiRequest('POST', '/api/courses', { body: '{bad json' });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.json.success, false);
  assert.equal(malformed.json.message, 'Malformed JSON request body');

  const missingCourse = await apiRequest('GET', '/api/courses/not-a-real-id');
  assert.equal(missingCourse.status, 404);
  assert.equal(missingCourse.json.success, false);
  assert.equal(missingCourse.json.message, 'Course not found');

  const missingUpdate = await apiRequest('PUT', '/api/courses/not-a-real-id', { body: validPayload() });
  assert.equal(missingUpdate.status, 404);

  const missingDelete = await apiRequest('DELETE', '/api/courses/not-a-real-id');
  assert.equal(missingDelete.status, 404);

  const unknownRoute = await apiRequest('GET', '/api/unknown');
  assert.equal(unknownRoute.status, 404);
  assert.equal(unknownRoute.json.success, false);
  assert.equal(unknownRoute.json.message, 'Route not found');
});

test('persists courses for a new server instance', async () => {
  const created = await apiRequest('POST', '/api/courses', { body: validPayload({ title: 'Persistence Check' }) });
  assert.equal(created.status, 201);
  const courseId = created.json.data.id;

  const secondServer = app.listen(0, '127.0.0.1');
  await once(secondServer, 'listening');
  const secondBaseUrl = `http://127.0.0.1:${secondServer.address().port}`;

  try {
    const response = await fetch(`${secondBaseUrl}/api/courses/${courseId}`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.id, courseId);
    assert.equal(body.data.title, 'Persistence Check');
  } finally {
    await closeServer(secondServer);
    await apiRequest('DELETE', `/api/courses/${courseId}`);
  }
});

test('handles concurrent creates, updates, and deletes', async () => {
  const creations = await Promise.all(
    Array.from({ length: 5 }, (_, index) => apiRequest('POST', '/api/courses', {
      body: validPayload({ title: `Concurrent Course ${index + 1}` })
    }))
  );

  assert.ok(creations.every((response) => response.status === 201));
  const ids = creations.map((response) => response.json.data.id);
  assert.equal(new Set(ids).size, ids.length);

  const updates = await Promise.all(creations.map((response, index) => apiRequest('PUT', `/api/courses/${response.json.data.id}`, {
    body: validPayload({ title: `Updated Concurrent Course ${index + 1}`, price: 10 + index })
  })));
  assert.ok(updates.every((response) => response.status === 200));

  const deletes = await Promise.all(creations.map((response) => apiRequest('DELETE', `/api/courses/${response.json.data.id}`)));
  assert.ok(deletes.every((response) => response.status === 204));

  for (const id of ids) {
    const response = await apiRequest('GET', `/api/courses/${id}`);
    assert.equal(response.status, 404);
  }

  const stored = JSON.parse(await fs.readFile(dataFilePath, 'utf8'));
  assert.ok(Array.isArray(stored));
  assert.ok(stored.every((course) => typeof course.id === 'string' && typeof course.title === 'string'));
});

test('returns a safe 500 when the data file is malformed or invalid', async () => {
  const original = await fs.readFile(dataFilePath, 'utf8');

  try {
    await fs.writeFile(dataFilePath, '{ malformed json\n', 'utf8');
    const malformed = await apiRequest('GET', '/api/courses');
    assert.equal(malformed.status, 500);
    assert.equal(malformed.json.success, false);
    assert.equal(malformed.json.message, 'Course data file contains malformed JSON');
    assert.ok(!malformed.text.includes(dataFilePath));

    await fs.writeFile(dataFilePath, '[{"id":"incomplete"}]\n', 'utf8');
    const invalid = await apiRequest('GET', '/api/courses');
    assert.equal(invalid.status, 500);
    assert.equal(invalid.json.success, false);
    assert.equal(invalid.json.message, 'Course data file contains invalid course records');
    assert.ok(!invalid.text.includes(dataFilePath));
  } finally {
    await fs.writeFile(dataFilePath, original, 'utf8');
  }

  const recovered = await apiRequest('GET', '/api/courses');
  assert.equal(recovered.status, 200);
  assert.equal(recovered.json.success, true);
});

test('rejects oversized JSON bodies', async () => {
  const response = await apiRequest('POST', '/api/courses', {
    body: validPayload({ title: 'x'.repeat(150000) })
  });

  assert.equal(response.status, 413);
  assert.equal(response.json.success, false);
  assert.equal(response.json.message, 'Request body too large');
});
