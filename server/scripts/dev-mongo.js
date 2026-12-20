/**
 * Starts a persistent in-memory MongoDB (single instance, fixed port 27017)
 * so the API + seed scripts can talk to it during local development
 * without installing MongoDB. Dev helper only — tests boot their own.
 *
 * Usage: node scripts/dev-mongo.js   (keeps running until Ctrl+C)
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

async function main() {
  const mongod = await MongoMemoryServer.create({
    instance: { port: 27017, ip: '127.0.0.1', dbName: 'voltshare' },
  });
  console.log(`In-memory MongoDB ready at ${mongod.getUri('voltshare')}`);

  const shutdown = async () => {
    console.log('\nStopping in-memory MongoDB...');
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
