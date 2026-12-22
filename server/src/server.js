const createApp = require('./app');
const config = require('./config/env');
const { connectDB, closeDB } = require('./config/db');

async function start() {
  await connectDB();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`VoltShare API running on http://localhost:${config.port} (${config.env})`);
  });

  // Graceful shutdown so in-flight requests finish on SIGINT/SIGTERM
  const shutdown = (signal) => async () => {
    console.log(`\n${signal} received, closing server...`);
    server.close(() => process.exit(0));
    try {
      await closeDB();
    } catch {
      /* already closing */
    }
    setTimeout(() => process.exit(1), 5000).unref();
  };
  process.on('SIGINT', shutdown('SIGINT'));
  process.on('SIGTERM', shutdown('SIGTERM'));
}

start();
