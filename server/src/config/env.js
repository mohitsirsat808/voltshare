/**
 * Centralised, validated access to environment variables.
 * The app fails fast (with a readable message) when a required
 * variable is missing instead of crashing later at runtime.
 */
require('dotenv').config();

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  // Only hard-fail outside of tests (tests set everything themselves).
  if (process.env.NODE_ENV !== 'test') {
    console.error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
        'Copy server/.env.example to server/.env and fill in the values.'
    );
    process.exit(1);
  }
}

const config = {
  port: Number(process.env.PORT) || 5000,
  env: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/voltshare',
  jwtSecret: process.env.JWT_SECRET || 'test-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

module.exports = config;
