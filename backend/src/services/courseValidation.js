const COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const COURSE_STATUSES = ['Draft', 'Published', 'Archived'];
const EDITABLE_FIELDS = [
  'title',
  'description',
  'instructor',
  'category',
  'level',
  'duration',
  'price',
  'status'
];
const SERVER_MANAGED_FIELDS = ['id', 'createdAt', 'updatedAt'];
const COURSE_FIELDS = [...SERVER_MANAGED_FIELDS, ...EDITABLE_FIELDS];
const REQUIRED_STRING_FIELDS = ['title', 'description', 'instructor', 'category', 'duration'];

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function addError(errors, field, message) {
  errors.push({ field, message });
}

function validateStringField(payload, field, errors) {
  const value = payload[field];

  if (typeof value !== 'string') {
    addError(errors, field, `${field} must be a string`);
    return undefined;
  }

  const trimmedValue = value.trim();
  if (trimmedValue.length === 0) {
    addError(errors, field, `${field} is required`);
    return undefined;
  }

  return trimmedValue;
}

function validateEnumField(payload, field, allowedValues, errors) {
  const value = payload[field];

  if (typeof value !== 'string') {
    addError(errors, field, `${field} must be a string`);
    return undefined;
  }

  if (!allowedValues.includes(value)) {
    addError(errors, field, `${field} must be one of: ${allowedValues.join(', ')}`);
    return undefined;
  }

  return value;
}

function validateCoursePayload(payload) {
  const errors = [];

  if (!isPlainObject(payload)) {
    return {
      success: false,
      errors: [{ field: 'body', message: 'Request body must be a JSON object' }]
    };
  }

  for (const field of Object.keys(payload)) {
    if (SERVER_MANAGED_FIELDS.includes(field)) {
      addError(errors, field, `${field} is server-managed and cannot be supplied`);
    } else if (!EDITABLE_FIELDS.includes(field)) {
      addError(errors, field, `${field} is not an allowed course field`);
    }
  }

  const normalized = {};

  for (const field of REQUIRED_STRING_FIELDS) {
    normalized[field] = validateStringField(payload, field, errors);
  }

  normalized.level = validateEnumField(payload, 'level', COURSE_LEVELS, errors);
  normalized.status = validateEnumField(payload, 'status', COURSE_STATUSES, errors);

  const price = payload.price;
  if (typeof price !== 'number' || !Number.isFinite(price)) {
    addError(errors, 'price', 'price must be a finite number');
    normalized.price = undefined;
  } else if (price < 0) {
    addError(errors, 'price', 'price must be greater than or equal to 0');
    normalized.price = undefined;
  } else {
    normalized.price = price;
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: normalized };
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isIsoTimestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isCourseRecord(course) {
  if (!isPlainObject(course)) {
    return false;
  }

  const expectedFields = new Set(COURSE_FIELDS);
  const actualFields = Object.keys(course);
  if (actualFields.length !== expectedFields.size || actualFields.some((field) => !expectedFields.has(field))) {
    return false;
  }

  return isNonEmptyString(course.id)
    && REQUIRED_STRING_FIELDS.every((field) => isNonEmptyString(course[field]))
    && COURSE_LEVELS.includes(course.level)
    && COURSE_STATUSES.includes(course.status)
    && typeof course.price === 'number'
    && Number.isFinite(course.price)
    && course.price >= 0
    && isIsoTimestamp(course.createdAt)
    && isIsoTimestamp(course.updatedAt);
}

module.exports = {
  COURSE_FIELDS,
  COURSE_LEVELS,
  COURSE_STATUSES,
  EDITABLE_FIELDS,
  SERVER_MANAGED_FIELDS,
  isCourseRecord,
  validateCoursePayload
};
