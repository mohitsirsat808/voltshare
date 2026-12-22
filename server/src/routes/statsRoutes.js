const router = require('express').Router();
const s = require('../controllers/statsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/platform', s.platformStats);
router.get('/host', protect, authorize('host'), s.hostStats);
router.get('/driver', protect, s.driverStats);

module.exports = router;
