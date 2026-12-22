const mongoose = require('mongoose');
const config = require('../config/env');


function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong on the server';
  let errors = err.errors && Array.isArray(err.errors) ? err.errors : undefined;

  // Mongoose schema validation -> 400 with per-field messages
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Please fix the highlighted fields';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for "${err.path}"`;
  }

  // Duplicate unique key (e.g. email already registered) -> 409
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `That ${field} is already in use`;
    errors = [{ field, message: `${field} is already taken` }];
  }

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body must be valid JSON';
  }

  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl} ->`, err);
    if (config.env === 'production') message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}

module.exports = errorHandler;
