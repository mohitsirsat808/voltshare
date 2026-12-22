const ApiError = require('../utils/ApiError');

/** 404 for any unmatched route,it is expressed in the standard error shape and format. */
function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
