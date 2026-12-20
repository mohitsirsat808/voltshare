const Booking = require('../models/Booking');
const Charger = require('../models/Charger');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateBooking, validateReview, timeToMinutes, intervalsOverlap } = require('../utils/validators');

const ACTIVE_STATUSES = ['pending', 'confirmed'];

/**
 * POST /api/bookings (driver)
 * Creates a booking request after checking for slot conflicts on the
 * target charger. Cost is computed server-side from the charger price.
 */
exports.createBooking = asyncHandler(async (req, res) => {
  const { errors, value } = validateBooking(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  const charger = await Charger.findById(value.chargerId);
  if (!charger) throw ApiError.notFound('Charger not found');
  if (!charger.isAvailable) throw ApiError.conflict('This charger is currently paused by the host');

  // A driver cannot book their own charger
  if (String(charger.host) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot book your own charger');
  }

  // 1. Load every active booking of this charger on the requested date
  const existing = await Booking.find({
    charger: charger._id,
    date: value.date,
    status: { $in: ACTIVE_STATUSES },
  }).lean();

  // 2. Reject the request if any of them overlaps the requested window
  const newStart = timeToMinutes(value.startTime);
  const newEnd = timeToMinutes(value.endTime);
  const clash = existing.find((b) =>
    intervalsOverlap(newStart, newEnd, timeToMinutes(b.startTime), timeToMinutes(b.endTime))
  );
  if (clash) {
    throw ApiError.conflict(
      `That slot clashes with an existing ${clash.status} booking (${clash.startTime}–${clash.endTime}). Please pick another time.`,
      [{ field: 'startTime', message: 'Slot unavailable' }]
    );
  }

  const durationHours = (newEnd - newStart) / 60;
  const booking = await Booking.create({
    charger: charger._id,
    driver: req.user._id,
    host: charger.host,
    date: value.date,
    startTime: value.startTime,
    endTime: value.endTime,
    durationHours,
    energyKwh: value.energyKwh,
    estimatedCost: Math.round(value.energyKwh * charger.pricePerKwh * 100) / 100,
    paymentMethod: value.paymentMethod,
    notes: value.notes,
  });

  res.status(201).json({
    success: true,
    message: 'Booking request sent to the host',
    data: { booking: booking.toJSON() },
  });
});

/** GET /api/bookings/driver (protected) — bookings made by the current user */
exports.myDriverBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ driver: req.user._id })
    .populate('charger', 'title address connectorType pricePerKwh powerKW ratingAvg ratingCount')
    .sort({ date: -1, startTime: -1 });
  res.json({ success: true, data: { bookings: bookings.map((b) => b.toJSON()) } });
});

/** GET /api/bookings/host (host) — requests received on the user's chargers */
exports.myHostBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ host: req.user._id })
    .populate('charger', 'title address connectorType pricePerKwh powerKW')
    .populate('driver', 'name phone')
    .sort({ date: -1, startTime: -1 });
  res.json({ success: true, data: { bookings: bookings.map((b) => b.toJSON()) } });
});

/**
 * PATCH /api/bookings/:id/status  { action: confirm|reject|cancel|complete }
 * Enforces the state machine in Booking.TRANSITIONS plus ownership rules:
 *   - confirm / reject / complete -> charger host only
 *   - cancel -> driver (until start time) or host, never after completion
 */
exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const transition = Booking.TRANSITIONS[action];
  if (!transition) {
    throw ApiError.badRequest(`Unknown action "${action}". Use confirm, reject, cancel or complete.`);
  }

  const booking = await Booking.findById(req.params.id).populate('charger', 'host title');
  if (!booking) throw ApiError.notFound('Booking not found');

  if (!transition.from.includes(booking.status)) {
    throw ApiError.conflict(`Cannot ${action} a booking that is "${booking.status}"`);
  }

  const isHost = String(booking.charger.host || booking.host) === String(req.user._id);
  const isDriver = String(booking.driver) === String(req.user._id);

  if (['confirm', 'reject', 'complete'].includes(action) && !isHost) {
    throw ApiError.forbidden('Only the charger host can perform this action');
  }
  if (action === 'cancel' && !isDriver && !isHost) {
    throw ApiError.forbidden('Only the driver or the host can cancel a booking');
  }

  // Drivers may cancel only before the session has started
  if (action === 'cancel' && isDriver && booking.date === new Date().toISOString().slice(0, 10)) {
    const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
    if (nowMinutes >= timeToMinutes(booking.startTime)) {
      throw ApiError.conflict('The session has already started — contact the host to cancel');
    }
  }

  booking.status = transition.to;
  if (action === 'cancel') booking.cancelReason = (req.body.reason || '').trim().slice(0, 300);
  if (action === 'complete') booking.paymentStatus = 'paid'; // host received the payment on completion
  await booking.save();

  res.json({
    success: true,
    message: `Booking ${transition.to}`,
    data: { booking: booking.toJSON() },
  });
});

/**
 * PATCH /api/bookings/:id/review  { rating, review } (driver)
 * Only the booking's own driver, and only once completed. Recomputes
 * the charger's rolling rating from every reviewed booking.
 */
exports.reviewBooking = asyncHandler(async (req, res) => {
  const { errors, value } = validateReview(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound('Booking not found');
  if (String(booking.driver) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only review your own bookings');
  }
  if (booking.status !== 'completed') {
    throw ApiError.conflict('You can review a charger only after your session is completed');
  }

  booking.rating = value.rating;
  booking.review = value.review;
  await booking.save();

  // Recompute the charger rating aggregate
  const [agg] = await Booking.aggregate([
    { $match: { charger: booking.charger, rating: { $exists: true, $ne: null } } },
    { $group: { _id: '$charger', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Charger.findByIdAndUpdate(booking.charger, {
    ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0,
    ratingCount: agg ? agg.count : 0,
  });

  res.json({ success: true, message: 'Thanks for the review!', data: { booking: booking.toJSON() } });
});
