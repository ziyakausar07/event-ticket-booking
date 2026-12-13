const AppError = require('../utils/AppError');

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
  }

  // Prisma known request errors
  if (err && err.code === 'P2002') {
    return res.status(409).json({
      message: 'A record with this unique value already exists.',
    });
  }

  if (err && err.code === 'P2025') {
    return res.status(404).json({
      message: 'Requested record was not found.',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    message: 'Internal server error',
  });
}

module.exports = errorHandler;

