const courseService = require('../services/courseService');

async function listCourses(req, res) {
  const courses = await courseService.listCourses();
  res.status(200).json({
    success: true,
    data: courses,
    message: 'Courses retrieved successfully'
  });
}

async function getCourse(req, res) {
  const course = await courseService.getCourseById(req.params.id);
  res.status(200).json({
    success: true,
    data: course,
    message: 'Course retrieved successfully'
  });
}

async function createCourse(req, res) {
  const course = await courseService.createCourse(req.body);
  res.status(201).json({
    success: true,
    data: course,
    message: 'Course created successfully'
  });
}

async function updateCourse(req, res) {
  const course = await courseService.updateCourse(req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: course,
    message: 'Course updated successfully'
  });
}

async function deleteCourse(req, res) {
  await courseService.deleteCourse(req.params.id);
  res.status(204).end();
}

module.exports = {
  createCourse,
  deleteCourse,
  getCourse,
  listCourses,
  updateCourse
};
