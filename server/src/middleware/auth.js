const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const config = require('../config/env');

/**
 * Verifies the JWT in the Authorization header and attaches the
 * loaded user document to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('No token provided. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(header.split(' ')[1], config.jwtSecret);
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again.' : 'Invalid token. Please log in again.'
    );
  }

  const user = await User.findById(decoded.id);
  if (!user) throw ApiError.unauthorized('The account for this token no longer exists.');

  req.user = user;
  next();
});

/**
 * Restricts a route to certain roles, e.g. authorize('host').
 * Must run after `protect`.
 */
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden(`This action requires role: ${roles.join(' or ')}`));
  }
  next();
};

module.exports = { protect, authorize };
