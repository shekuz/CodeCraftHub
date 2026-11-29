function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve()
      .then(() => handler(req, res, next))
      .catch(next);
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
}

function sendServiceError(res, error) {
  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  const response = {
    success: false,
    message: error.message || 'Internal server error'
  };

  if (Array.isArray(error.errors)) {
    response.errors = error.errors.map((fieldError) => ({
      field: String(fieldError.field),
      message: String(fieldError.message)
    }));
  }

  return res.status(statusCode).json(response);
}

function errorHandler(error, req, res, next) {
  if (error.name === 'CourseValidationError'
    || error.name === 'CourseNotFoundError'
    || error.name === 'CourseDataIntegrityError') {
    return sendServiceError(res, error);
  }

  if (error && error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
      errors: [{ field: 'body', message: 'Request body must be valid JSON' }]
    });
  }

  if (error && error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body too large'
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
}

module.exports = {
  asyncHandler,
  errorHandler,
  notFoundHandler
};
