/**
 * Centralised, validated access to environment variables.
 *
 * Zero-config friendly: when server/.env does not exist it is created
 * automatically with working defaults — an empty MONGO_URI (→ temporary
 * in-memory MongoDB, see config/db.js) and a development JWT secret.
 * Point MONGO_URI at Atlas or a local MongoDB whenever you want real,
 * persistent storage.
 */
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '..', '.env');

if (process.env.NODE_ENV !== 'test' && !fs.existsSync(envPath)) {
  fs.writeFileSync(
    envPath,
    [
      '# Auto-generated on first run — edit freely.',
      '# Leave MONGO_URI empty to use a temporary in-memory MongoDB (dev only, data resets on restart).',
      '# Example (Atlas):  MONGO_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/voltshare',
      '# Example (local):  MONGO_URI=mongodb://127.0.0.1:27017/voltshare',
      'MONGO_URI=',
      'JWT_SECRET=voltshare-dev-secret-change-me',
      'PORT=5000',
      'NODE_ENV=development',
      '',
    ].join('\n')
  );
  console.log('No server/.env found — created one with defaults (temporary in-memory MongoDB, dev JWT secret).');
}

require('dotenv').config({ path: envPath });

if (process.env.NODE_ENV !== 'test' && !process.env.JWT_SECRET) {
  console.error(
    'Missing required environment variable: JWT_SECRET\n' +
      'server/.env should have been created automatically — restart the server,\n' +
      'or add JWT_SECRET to server/.env manually.'
  );
  process.exit(1);
}

const config = {
  port: Number(process.env.PORT) || 5000,
  env: process.env.NODE_ENV || 'development',
  // Empty string ⇒ zero-config in-memory MongoDB (db.js handles it)
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'test-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

module.exports = config;
