const express = require('express');
const courseController = require('../controllers/courseController');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post('/', asyncHandler(courseController.createCourse));
router.get('/', asyncHandler(courseController.listCourses));
router.get('/:id', asyncHandler(courseController.getCourse));
router.put('/:id', asyncHandler(courseController.updateCourse));
router.delete('/:id', asyncHandler(courseController.deleteCourse));

module.exports = router;
