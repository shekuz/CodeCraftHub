const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { isCourseRecord, validateCoursePayload } = require('./courseValidation');

const DATA_FILE_PATH = path.resolve(__dirname, '..', '..', 'data', 'courses.json');

let operationQueue = Promise.resolve();

class CourseValidationError extends Error {
  constructor(errors) {
    super('Validation failed');
    this.name = 'CourseValidationError';
    this.statusCode = 400;
    this.errors = errors;
  }
}

class CourseNotFoundError extends Error {
  constructor() {
    super('Course not found');
    this.name = 'CourseNotFoundError';
    this.statusCode = 404;
  }
}

class CourseDataIntegrityError extends Error {
  constructor(message = 'Course data integrity error') {
    super(message);
    this.name = 'CourseDataIntegrityError';
    this.statusCode = 500;
  }
}

function enqueue(operation) {
  const result = operationQueue.then(operation);
  operationQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function ensureDataFile() {
  await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });

  try {
    await fs.access(DATA_FILE_PATH);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      await fs.writeFile(DATA_FILE_PATH, '[]\n', 'utf8');
      return;
    }
    throw error;
  }
}

async function readCourses() {
  await ensureDataFile();

  const rawData = await fs.readFile(DATA_FILE_PATH, 'utf8');
  let courses;

  try {
    courses = JSON.parse(rawData);
  } catch {
    throw new CourseDataIntegrityError('Course data file contains malformed JSON');
  }

  if (!Array.isArray(courses)) {
    throw new CourseDataIntegrityError('Course data file must contain an array');
  }

  if (courses.some((course) => !isCourseRecord(course))) {
    throw new CourseDataIntegrityError('Course data file contains invalid course records');
  }

  return courses;
}

async function writeCourses(courses) {
  const directory = path.dirname(DATA_FILE_PATH);
  const tempFilePath = path.join(
    directory,
    `.${path.basename(DATA_FILE_PATH)}.${process.pid}.${crypto.randomUUID()}.tmp`
  );
  const serializedCourses = `${JSON.stringify(courses, null, 2)}\n`;

  try {
    await fs.writeFile(tempFilePath, serializedCourses, 'utf8');
    await fs.rename(tempFilePath, DATA_FILE_PATH);
  } finally {
    await fs.rm(tempFilePath, { force: true }).catch(() => undefined);
  }
}

function generateUniqueId(courses) {
  let id = crypto.randomUUID();
  while (courses.some((course) => course.id === id)) {
    id = crypto.randomUUID();
  }
  return id;
}

function validateInput(input) {
  const validation = validateCoursePayload(input);
  if (!validation.success) {
    throw new CourseValidationError(validation.errors);
  }
  return validation.data;
}

async function listCourses() {
  return enqueue(readCourses);
}

async function getCourseById(id) {
  return enqueue(async () => {
    const courses = await readCourses();
    const course = courses.find((item) => item.id === id);

    if (!course) {
      throw new CourseNotFoundError();
    }

    return course;
  });
}

async function createCourse(input) {
  const courseData = validateInput(input);

  return enqueue(async () => {
    const courses = await readCourses();
    const timestamp = new Date().toISOString();
    const course = {
      id: generateUniqueId(courses),
      ...courseData,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    courses.push(course);
    await writeCourses(courses);
    return course;
  });
}

async function updateCourse(id, input) {
  const courseData = validateInput(input);

  return enqueue(async () => {
    const courses = await readCourses();
    const courseIndex = courses.findIndex((course) => course.id === id);

    if (courseIndex === -1) {
      throw new CourseNotFoundError();
    }

    const existingCourse = courses[courseIndex];
    const updatedCourse = {
      id: existingCourse.id,
      ...courseData,
      createdAt: existingCourse.createdAt,
      updatedAt: new Date().toISOString()
    };

    courses[courseIndex] = updatedCourse;
    await writeCourses(courses);
    return updatedCourse;
  });
}

async function deleteCourse(id) {
  return enqueue(async () => {
    const courses = await readCourses();
    const courseIndex = courses.findIndex((course) => course.id === id);

    if (courseIndex === -1) {
      throw new CourseNotFoundError();
    }

    const [deletedCourse] = courses.splice(courseIndex, 1);
    await writeCourses(courses);
    return deletedCourse;
  });
}

module.exports = {
  CourseDataIntegrityError,
  CourseNotFoundError,
  CourseValidationError,
  createCourse,
  deleteCourse,
  getCourseById,
  listCourses,
  updateCourse
};
