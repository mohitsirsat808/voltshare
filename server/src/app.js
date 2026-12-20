const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const apiRouter = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const config = require('./config/env');

/** Express app (kept separate from server.js so tests can import it). */
function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors()); // dev-friendly: API may also run on a different port than the client
  app.use(express.json({ limit: '100kb' })); // reject oversized payloads early
  if (config.env !== 'test') app.use(morgan('dev'));

  app.use('/api', apiRouter);

  // Health probe for uptime checks / load balancers
  app.get('/health', (_req, res) => res.json({ status: 'ok', env: config.env }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
