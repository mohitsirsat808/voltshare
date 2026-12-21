const router = require('express').Router();
const c = require('../controllers/chargerController');
const { protect, authorize } = require('../middleware/auth');

router.route('/').get(c.listChargers);
router.get('/mine', protect, authorize('host'), c.myChargers);
router.route('/:id').get(c.getCharger);

// Host-only management endpoints
router.use(protect, authorize('host'));
router.post('/', c.createCharger);
router.route('/:id').put(c.updateCharger).delete(c.deleteCharger);
router.patch('/:id/availability', c.toggleAvailability);

module.exports = router;
