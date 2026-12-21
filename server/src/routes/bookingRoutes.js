const router = require('express').Router();
const c = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

router.use(protect); // every booking endpoint requires a logged-in user

router.post('/', c.createBooking);
router.get('/driver', c.myDriverBookings);
router.get('/host', c.myHostBookings);
router.patch('/:id/status', c.updateBookingStatus);
router.patch('/:id/review', c.reviewBooking);

module.exports = router;
