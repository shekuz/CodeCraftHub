const test = require('node:test');
const assert = require('node:assert/strict');
const { isCourseRecord, validateCoursePayload } = require('../src/services/courseValidation');

function validPayload(overrides = {}) {
  return {
    title: '  Introduction to JavaScript  ',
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

test('accepts a valid payload and normalizes strings', () => {
  const result = validateCoursePayload(validPayload());

  assert.equal(result.success, true);
  assert.equal(result.data.title, 'Introduction to JavaScript');
  assert.equal(result.data.price, 49.99);
  assert.equal(result.data.level, 'Beginner');
  assert.equal(result.data.status, 'Published');
});

test('rejects a non-object payload', () => {
  const result = validateCoursePayload(['not', 'an', 'object']);

  assert.equal(result.success, false);
  assert.deepEqual(result.errors, [
    { field: 'body', message: 'Request body must be a JSON object' }
  ]);
});

test('requires all editable fields', () => {
  const result = validateCoursePayload({ title: 'Only a title' });

  assert.equal(result.success, false);
  const fields = result.errors.map((error) => error.field);
  for (const field of ['description', 'instructor', 'category', 'level', 'duration', 'price', 'status']) {
    assert.ok(fields.includes(field), `expected error for ${field}`);
  }
});

test('rejects invalid level and status values', () => {
  const result = validateCoursePayload(validPayload({ level: 'beginner', status: 'Live' }));

  assert.equal(result.success, false);
  assert.ok(result.errors.some((error) => error.field === 'level'));
  assert.ok(result.errors.some((error) => error.field === 'status'));
});

test('rejects invalid prices', () => {
  for (const price of [-1, '49.99', Number.NaN, Number.POSITIVE_INFINITY, null]) {
    const result = validateCoursePayload(validPayload({ price }));
    assert.equal(result.success, false, `expected price ${String(price)} to be rejected`);
    assert.ok(result.errors.some((error) => error.field === 'price'));
  }
});

test('rejects server-managed and unknown fields', () => {
  const result = validateCoursePayload(validPayload({
    id: 'client-id',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    unexpected: true
  }));

  assert.equal(result.success, false);
  const fields = result.errors.map((error) => error.field);
  for (const field of ['id', 'createdAt', 'updatedAt', 'unexpected']) {
    assert.ok(fields.includes(field), `expected error for ${field}`);
  }
});

test('validates stored course records', () => {
  const validRecord = {
    id: 'course-id',
    ...validateCoursePayload(validPayload()).data,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z'
  };

  assert.equal(isCourseRecord(validRecord), true);
  assert.equal(isCourseRecord({ ...validRecord, price: -1 }), false);
  assert.equal(isCourseRecord({ ...validRecord, extra: 'field' }), false);
  assert.equal(isCourseRecord({ id: 'incomplete' }), false);
});
