const mongoose = require('mongoose');
const config = require('./env');

/**
 * Connect to MongoDB. Exits the process on failure because the
 * API is useless without a database connection.
 */
async function connectDB() {
  try {
    const conn = await mongoose.connect(config.mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
