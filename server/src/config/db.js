const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;

/**
 * Connect to MongoDB.
 * - MONGO_URI set   → connect to that instance (Atlas or local MongoDB).
 * - MONGO_URI empty → zero-config dev mode: a temporary in-memory MongoDB
 *   is started and auto-seeded with demo data; data resets on restart.
 *
 * Exits the process on failure because the API is useless without a
 * database connection — but only after printing an actionable checklist.
 */
async function connectDB() {
  let uri = config.mongoUri;

  if (!uri) {
    try {
      // mongodb-memory-server is a devDependency — always present after `npm install`
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri('voltshare');
      console.log('MONGO_URI not set → using a temporary in-memory MongoDB (data resets on restart).');
    } catch (err) {
      console.error(
        'Could not start the temporary in-memory MongoDB (MONGO_URI is not set).\n' +
          '  • Run `npm install` inside server/ so mongodb-memory-server is available, or\n' +
          '  • Set MONGO_URI in server/.env to a real MongoDB (Atlas or local).\n' +
          `Details: ${err.message}`
      );
      process.exit(1);
    }
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(
      `MongoDB connection failed: ${error.message}\n` +
        'Checklist:\n' +
        '  1. MONGO_URI in server/.env — format mongodb+srv://user:pass@cluster/voltshare\n' +
        '     (URL-encode special characters in the password).\n' +
        '  2. Using Atlas? Allowlist your IP: Network Access → Add IP (0.0.0.0/0 for testing).\n' +
        '  3. Using local MongoDB? Make sure the mongod service is running.\n' +
        '  4. Zero-config alternative: leave MONGO_URI empty in server/.env (in-memory mode).\n' +
        '  5. Run `npm run doctor` inside server/ to diagnose.'
    );
    process.exit(1);
  }

  // First boot on an empty database → load demo data automatically
  if (config.env !== 'test') {
    const User = require('../models/User');
    if ((await User.countDocuments()) === 0) {
      console.log('Empty database — loading demo data (demo accounts, chargers, sample bookings)...');
      const { runSeed } = require('../seed/seed');
      await runSeed();
    }
  }
}

/** Disconnect mongoose and stop the temporary in-memory MongoDB (if any). */
async function closeDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, closeDB };
