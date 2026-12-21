/**
 * VoltShare environment doctor — finds out quickly WHY the API will not
 * start on this machine. Run from the server/ folder:
 *
 *   npm run doctor
 *
 * Checks Node version, dependencies, server/.env, database reachability
 * and whether port 5000 is free, then prints a suggested next step.
 * Never prints secret values — only whether they are set.
 */
const fs = require('fs');
const path = require('path');
const net = require('net');

const ok = (msg) => console.log(`  ✅ ${msg}`);
const bad = (msg) => console.log(`  ❌ ${msg}`);
const warn = (msg) => console.log(`  ⚠️  ${msg}`);
const rootDir = path.join(__dirname, '..');

function checkPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(port, '127.0.0.1');
  });
}

async function main() {
  console.log('\nVoltShare doctor — checking the API environment\n');

  // 1. Node.js version
  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 18) ok(`Node.js ${process.versions.node} (18+ required)`);
  else bad(`Node.js ${process.versions.node} — VoltShare needs Node 18 or newer (https://nodejs.org)`);

  // 2. Dependencies installed?
  if (fs.existsSync(path.join(rootDir, 'node_modules', 'mongoose'))) {
    ok('Server dependencies installed (server/node_modules)');
  } else {
    bad('Server dependencies MISSING — run:  npm install   (inside server/)');
  }

  // 3. server/.env
  const envPath = path.join(rootDir, '.env');
  let uri = '';
  if (fs.existsSync(envPath)) {
    ok('server/.env exists');
    const raw = fs.readFileSync(envPath, 'utf8');
    const get = (key) => (raw.match(new RegExp(`^${key}=(.*)$`, 'm')) || [])[1]?.trim() || '';
    uri = get('MONGO_URI');
    const secret = get('JWT_SECRET');

    if (uri) {
      warn('MONGO_URI is set → real MongoDB mode (persistent data). Testing the connection below...');
    } else {
      ok('MONGO_URI is empty → zero-config mode: temporary in-memory MongoDB, auto-seeded with demo data');
    }
    if (secret) ok('JWT_SECRET is set');
    else bad('JWT_SECRET is empty → the server will refuse to start. Set it in server/.env');
  } else {
    warn('server/.env not found — it will be created automatically (with defaults) the next time the server starts.');
  }

  // 4. Database reachability
  if (uri) {
    try {
      const mongoose = require('mongoose');
      console.log('      testing MongoDB connection (up to ~10s)...');
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      ok(`MongoDB reachable at ${mongoose.connection.host}`);
      await mongoose.disconnect();
    } catch (err) {
      bad(`MongoDB NOT reachable: ${err.message}`);
      console.log('      • Atlas: allowlist your IP (Network Access → Add IP, 0.0.0.0/0 for testing)');
      console.log('      • Local: is the mongod service running?');
      console.log('      • Or empty MONGO_URI in server/.env for zero-config in-memory mode');
    }
  } else {
    // Zero-config mode: verify the in-memory server can actually start
    try {
      console.log('      testing in-memory MongoDB (first run may download binaries)...');
      const { MongoMemoryServer } = require(path.join(rootDir, 'node_modules', 'mongodb-memory-server'));
      const mem = await MongoMemoryServer.create({ instance: { port: 0 } });
      await mem.stop();
      ok('In-memory MongoDB starts correctly (zero-config mode is ready)');
    } catch (err) {
      bad(`In-memory MongoDB failed to start: ${err.message.split('\n')[0]}`);
      console.log('      • Run `npm install` inside server/, or set MONGO_URI in server/.env');
    }
  }

  // 5. Port 5000 free?
  if (await checkPortFree(5000)) {
    ok('Port 5000 is free');
  } else {
    bad('Port 5000 is ALREADY IN USE — close the other program, or set PORT=5001 in server/.env');
    console.log('      (if you change PORT, also update the proxy target in client/vite.config.js)');
  }

  console.log('\nNext step: start everything with  npm run dev  (project root, runs API + client together).');
  console.log('If problems persist, share the [server] output from that terminal.\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
