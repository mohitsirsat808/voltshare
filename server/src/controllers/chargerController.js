const Charger = require('../models/Charger');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { validateCharger } = require('../utils/validators');

/**
 * GET /api/chargers
 * Public browse + search. Supports:
 *   - geo search:        ?lat=&lng=&radiusKm=   (sorted by distance, $geoNear)
 *   - city search:       ?city=Bengaluru        (fallback when location is off)
 *   - text search:       ?q=koramangala
 *   - filters:           ?connectorType=&maxPrice=&minPower=&minRating=
 *   - pagination:        ?page=&limit=
 */
exports.listChargers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 9));
  const skip = (page - 1) * limit;

  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusKm = Math.min(50, Math.max(0.5, Number(req.query.radiusKm) || 10));
  const useGeo = Number.isFinite(lat) && Number.isFinite(lng);

  // Base filters shared by both pipelines
  const match = { isAvailable: true };
  if (req.query.connectorType) match.connectorType = req.query.connectorType;
  if (req.query.maxPrice) match.pricePerKwh = { $lte: Number(req.query.maxPrice) };
  if (req.query.minPower) match.powerKW = { $gte: Number(req.query.minPower) };
  if (req.query.q) {
    const rx = new RegExp(String(req.query.q).trim().split(/\s+/).join('|'), 'i');
    match.$or = [{ title: rx }, { 'address.city': rx }, { 'address.line1': rx }, { 'address.pincode': rx }];
  }

  let docs, total;
  if (useGeo) {
    // $geoNear must be the first stage and returns distance in metres
    const results = await Charger.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: radiusKm * 1000,
          query: match,
          spherical: true,
        },
      },
      { $facet: { items: [{ $skip: skip }, { $limit: limit }], totalCount: [{ $count: 'value' }] } },
    ]);
    docs = results[0].items.map((doc) => ({ ...doc, distanceKm: doc.distanceMeters / 1000 }));
    total = results[0].totalCount[0]?.value || 0;
  } else {
    if (req.query.city) match['address.city'] = new RegExp(`^${String(req.query.city).trim()}$`, 'i');
    const filter = Charger.find(match).sort({ ratingAvg: -1, createdAt: -1 });
    [docs, total] = await Promise.all([filter.skip(skip).limit(limit).lean(), Charger.countDocuments(match)]);
  }

  res.json({
    success: true,
    data: {
      chargers: docs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      searchMode: useGeo ? 'geo' : 'browse',
    },
  });
});

/** GET /api/chargers/mine (host) */
exports.myChargers = asyncHandler(async (req, res) => {
  const chargers = await Charger.find({ host: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: { chargers } });
});

/** GET /api/chargers/:id (public) */
exports.getCharger = asyncHandler(async (req, res) => {
  const charger = await Charger.findById(req.params.id).populate('host', 'name phone createdAt');
  if (!charger) throw ApiError.notFound('Charger not found');

  const reviews = await Booking.find(
    { charger: charger._id, rating: { $exists: true } },
    { rating: 1, review: 1, createdAt: 1 }
  )
    .populate('driver', 'name')
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ success: true, data: { charger, reviews } });
});

/** POST /api/chargers (host) */
exports.createCharger = asyncHandler(async (req, res) => {
  const { errors, value } = validateCharger(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  const charger = await Charger.create({
    ...value,
    host: req.user._id,
    location: { type: 'Point', coordinates: [value.location.lng, value.location.lat] },
  });

  res.status(201).json({ success: true, message: 'Charger listed successfully', data: { charger } });
});

/** PUT /api/chargers/:id (host owner) */
exports.updateCharger = asyncHandler(async (req, res) => {
  const charger = await Charger.findById(req.params.id);
  if (!charger) throw ApiError.notFound('Charger not found');
  if (String(charger.host) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only edit your own chargers');
  }

  const { errors, value } = validateCharger(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  Object.assign(charger, value, {
    location: { type: 'Point', coordinates: [value.location.lng, value.location.lat] },
  });
  await charger.save();

  res.json({ success: true, message: 'Charger updated successfully', data: { charger } });
});

/**
 * PATCH /api/chargers/:id/availability (host owner)
 * Toggle the listing without deleting it.
 */
exports.toggleAvailability = asyncHandler(async (req, res) => {
  const charger = await Charger.findById(req.params.id);
  if (!charger) throw ApiError.notFound('Charger not found');
  if (String(charger.host) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only manage your own chargers');
  }

  charger.isAvailable = typeof req.body.isAvailable === 'boolean' ? req.body.isAvailable : !charger.isAvailable;
  await charger.save();

  res.json({
    success: true,
    message: charger.isAvailable ? 'Charger is now listed' : 'Charger is now paused',
    data: { charger },
  });
});

/**
 * DELETE /api/chargers/:id (host owner)
 * Blocked while the charger still has pending/confirmed bookings.
 */
exports.deleteCharger = asyncHandler(async (req, res) => {
  const charger = await Charger.findById(req.params.id);
  if (!charger) throw ApiError.notFound('Charger not found');
  if (String(charger.host) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only delete your own chargers');
  }

  const activeBookings = await Booking.countDocuments({
    charger: charger._id,
    status: { $in: ['pending', 'confirmed'] },
  });
  if (activeBookings > 0) {
    throw ApiError.conflict(
      `This charger has ${activeBookings} upcoming booking(s). Handle them first, or pause the listing instead.`
    );
  }

  await charger.deleteOne();
  res.json({ success: true, message: 'Charger deleted' });
});
