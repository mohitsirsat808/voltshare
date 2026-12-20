const Booking = require('../models/Booking');
const Charger = require('../models/Charger');
const asyncHandler = require('../utils/asyncHandler');

const MONTHS_BACK = 6;

/** "YYYY-MM-DD" string of the first day N months ago (UTC). */
function monthsAgoStr(n) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - n);
  d.setUTCDate(1);
  return d.toISOString().slice(0, 10);
}

/**
 * GET /api/stats/host (host)
 * Aggregation pipelines: monthly earnings, status breakdown,
 * earnings per charger and quick counters.
 */
exports.hostStats = asyncHandler(async (req, res) => {
  const hostId = req.user._id;
  const since = monthsAgoStr(MONTHS_BACK - 1);

  const [monthlyEarnings, statusBreakdown, perCharger, counts] = await Promise.all([
    Booking.aggregate([
      { $match: { host: hostId, status: 'completed', date: { $gte: since } } },
      { $group: { _id: { $substrCP: ['$date', 0, 7] }, earnings: { $sum: '$estimatedCost' }, sessions: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', earnings: { $round: ['$earnings', 2] }, sessions: 1 } },
    ]),
    Booking.aggregate([
      { $match: { host: hostId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Booking.aggregate([
      { $match: { host: hostId, status: 'completed' } },
      {
        $group: {
          _id: '$charger',
          earnings: { $sum: '$estimatedCost' },
          sessions: { $sum: 1 },
          energy: { $sum: '$energyKwh' },
        },
      },
      { $sort: { earnings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'chargers',
          localField: '_id',
          foreignField: '_id',
          as: 'charger',
        },
      },
      { $unwind: '$charger' },
      {
        $project: {
          _id: 0,
          chargerId: '$_id',
          title: '$charger.title',
          city: '$charger.address.city',
          earnings: { $round: ['$earnings', 2] },
          sessions: 1,
          energy: { $round: ['$energy', 2] },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { host: hostId } },
      { $group: { _id: null, total: { $sum: 1 }, pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } } } },
    ]),
  ]);

  const totalEarnings = monthlyEarnings.reduce((sum, m) => sum + m.earnings, 0);

  res.json({
    success: true,
    data: {
      monthlyEarnings,
      statusBreakdown,
      topChargers: perCharger,
      totals: {
        lifetimeEarnings: Math.round(totalEarnings * 100) / 100,
        pendingRequests: counts[0]?.pending || 0,
        totalBookings: counts[0]?.total || 0,
      },
    },
  });
});

/**
 * GET /api/stats/driver (protected)
 * Monthly spend, status breakdown and quick counters.
 */
exports.driverStats = asyncHandler(async (req, res) => {
  const driverId = req.user._id;
  const since = monthsAgoStr(MONTHS_BACK - 1);

  const [monthlySpend, statusBreakdown, favouriteChargers] = await Promise.all([
    Booking.aggregate([
      { $match: { driver: driverId, status: 'completed', date: { $gte: since } } },
      { $group: { _id: { $substrCP: ['$date', 0, 7] }, spend: { $sum: '$estimatedCost' }, sessions: { $sum: 1 }, energy: { $sum: '$energyKwh' } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', spend: { $round: ['$spend', 2] }, sessions: 1, energy: { $round: ['$energy', 2] } } },
    ]),
    Booking.aggregate([
      { $match: { driver: driverId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Booking.aggregate([
      { $match: { driver: driverId, status: 'completed' } },
      { $group: { _id: '$charger', sessions: { $sum: 1 }, spend: { $sum: '$estimatedCost' } } },
      { $sort: { sessions: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'chargers', localField: '_id', foreignField: '_id', as: 'charger' } },
      { $unwind: '$charger' },
      { $project: { _id: 0, title: '$charger.title', city: '$charger.address.city', sessions: 1, spend: { $round: ['$spend', 2] } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      monthlySpend,
      statusBreakdown,
      favouriteChargers,
      totals: {
        lifetimeSpend: Math.round(monthlySpend.reduce((s, m) => s + m.spend, 0) * 100) / 100,
        energyCharged: Math.round(monthlySpend.reduce((s, m) => s + m.energy, 0) * 100) / 100,
      },
    },
  });
});

/** GET /api/stats/platform (public) — hero numbers for the landing page */
exports.platformStats = asyncHandler(async (_req, res) => {
  const [chargers, cities, sessions, energyAgg] = await Promise.all([
    Charger.countDocuments({ isAvailable: true }),
    Charger.distinct('address.city'),
    Booking.countDocuments({ status: 'completed' }),
    Booking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, kwh: { $sum: '$energyKwh' } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      activeChargers: chargers,
      cities: cities.length,
      sessionsCompleted: sessions,
      energySharedKwh: Math.round((energyAgg[0]?.kwh || 0) * 10) / 10,
    },
  });
});
