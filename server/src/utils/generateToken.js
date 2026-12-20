const jwt = require('jsonwebtoken');
const config = require('../config/env');

/** Signs a short-lived JWT containing the user id and role. */
function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

module.exports = signToken;
