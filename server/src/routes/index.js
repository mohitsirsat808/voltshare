const router = require('express').Router();

router.get('/', (_req, res) =>
  res.json({
    success: true,
    name: 'VoltShare API',
    version: '1.0.0',
    endpoints: ['/api/auth', '/api/chargers', '/api/bookings', '/api/stats'],
  })
);
router.use('/auth', require('./authRoutes'));
router.use('/chargers', require('./chargerRoutes'));
router.use('/bookings', require('./bookingRoutes'));
router.use('/stats', require('./statsRoutes'));

module.exports = router;
