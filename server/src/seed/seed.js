/**
 * Seed script: creates demo accounts, chargers around Bengaluru and a
 * spread of bookings so the dashboards, map search and charts have data.
 *
 * Usage:  npm run seed              (from the server/ folder)
 * Reset:  npm run seed -- --fresh   (drops existing VoltShare data first)
 */
const mongoose = require('mongoose');
const config = require('../config/env');

const User = require('../models/User');
const Charger = require('../models/Charger');
const Booking = require('../models/Booking');

const demoUsers = [
  {
    name: 'Demo Driver',
    email: 'driver@voltshare.in',
    password: 'driver123', // letters + numbers, >= 8 chars
    phone: '9876543210',
    role: 'driver',
  },
  {
    name: 'Demo Host',
    email: 'host@voltshare.in',
    password: 'host1234',
    phone: '9876500011',
    role: 'host',
  },
  {
    name: 'Priya Sharma',
    email: 'priya@voltshare.in',
    password: 'priya123',
    phone: '9812345670',
    role: 'host',
  },
];

// Realistic Bengaluru neighbourhood coordinates [lat, lng]
const chargers = [
  {
    title: '7.4 kW Home Charger – Koramangala 5th Block',
    description: 'Dedicated parking spot right next to the main road. Easy entry, well lit at night.',
    location: { lat: 12.9345, lng: 77.6163 },
    address: { line1: '5th Block, Koramangala', city: 'Bengaluru', state: 'Karnataka', pincode: '560095' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 14,
    amenities: ['Covered Parking', '24x7 Access', 'Security Camera'],
  },
  {
    title: 'Fast AC Charger – Indiranagar 100ft Road',
    description: 'Near the metro station. Cafes and shops within walking distance.',
    location: { lat: 12.9719, lng: 77.6412 },
    address: { line1: '100 Ft Road, Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038' },
    connectorType: 'Type 2',
    powerKW: 11,
    pricePerKwh: 16,
    amenities: ['Cafe Nearby', 'Shopping Nearby', 'Waiting Lounge'],
  },
  {
    title: 'Bharat AC-001 – Whitefield Society Gate',
    description: 'Gated community charger near the visitor parking. Call on arrival, security will guide you.',
    location: { lat: 12.9698, lng: 77.7499 },
    address: { line1: 'Prestige Shantiniketan Road, Whitefield', city: 'Bengaluru', state: 'Karnataka', pincode: '560066' },
    connectorType: 'Bharat AC-001',
    powerKW: 3.3,
    pricePerKwh: 10,
    amenities: ['Security Camera', 'Restroom'],
  },
  {
    title: 'Covered Parking + Type 2 – Jayanagar 4th Block',
    description: 'Shaded parking beside our duplex. Usually free on weekdays after 6 PM.',
    location: { lat: 12.9250, lng: 77.5938 },
    address: { line1: '4th Block, Jayanagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560011' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 13,
    amenities: ['Covered Parking', 'Restroom'],
  },
  {
    title: 'Overnight Friendly Charger – HSR Layout Sector 2',
    description: 'Perfect for overnight top-ups. Quiet street, camera monitored.',
    location: { lat: 12.9116, lng: 77.6389 },
    address: { line1: 'Sector 2, HSR Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560102' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 12,
    amenities: ['24x7 Access', 'Security Camera'],
  },
  {
    title: '11 kW Wallbox – Marathahalli Bridge Side',
    description: 'Quick top-up while shopping at the nearby mall.',
    location: { lat: 12.9569, lng: 77.7011 },
    address: { line1: 'Marathahalli Main Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560037' },
    connectorType: 'Type 2',
    powerKW: 11,
    pricePerKwh: 15,
    amenities: ['Shopping Nearby', 'Cafe Nearby', 'WiFi'],
  },
  {
    title: 'Home Charger – Hebbal Lake Road',
    description: 'Right on the way to the airport highway. Ideal before a long drive.',
    location: { lat: 13.0358, lng: 77.5970 },
    address: { line1: 'Lake Road, Hebbal', city: 'Bengaluru', state: 'Karnataka', pincode: '560024' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 14,
    amenities: ['Covered Parking', '24x7 Access'],
  },
  {
    title: 'Bharat AC-001 – Yelahanka New Town',
    description: 'Budget slow charger, good for long stops.',
    location: { lat: 13.1007, lng: 77.5963 },
    address: { line1: 'New Town Main Road, Yelahanka', city: 'Bengaluru', state: 'Karnataka', pincode: '560064' },
    connectorType: 'Bharat AC-001',
    powerKW: 3.3,
    pricePerKwh: 9,
    amenities: ['Restroom'],
  },
  {
    title: 'Type 2 + Waiting Lounge – BTM Layout',
    description: 'Apartment visitor slot with a small lounge and tea shop next door.',
    location: { lat: 12.9166, lng: 77.6101 },
    address: { line1: '2nd Stage, BTM Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560076' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 12,
    amenities: ['Waiting Lounge', 'Security Camera'],
  },
];

// Extra chargers belonging to the third user so "top chargers" lists vary
const priyaChargers = [
  {
    title: '7.4 kW charger – Electronic City Phase 1',
    description: 'Inside a private layout near the tech parks. Weekend slots open.',
    location: { lat: 12.8452, lng: 77.6603 },
    address: { line1: 'Phase 1, Electronic City', city: 'Bengaluru', state: 'Karnataka', pincode: '560100' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 11,
    amenities: ['Covered Parking', 'Cafe Nearby'],
  },
  {
    title: 'Fast charger – MG Road Central',
    description: 'Prime location with paid basement parking next to the charger.',
    location: { lat: 12.9756, lng: 77.6068 },
    address: { line1: 'MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    connectorType: 'Type 2',
    powerKW: 15,
    pricePerKwh: 18,
    amenities: ['Shopping Nearby', 'Waiting Lounge', 'WiFi', '24x7 Access'],
  },
];

function daysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

function pick(arr, i) {
  return arr[i % arr.length];
}

async function runSeed({ fresh = false } = {}) {
  const ownsConnection = mongoose.connection.readyState === 0;
  if (ownsConnection) {
    if (!config.mongoUri) {
      console.error(
        'MONGO_URI is empty (zero-config in-memory mode). The API seeds its temporary\n' +
          'database automatically on start-up, so `npm run seed` is not needed.\n' +
          'To seed a real database, set MONGO_URI in server/.env first.'
      );
      process.exit(1);
    }
    await mongoose.connect(config.mongoUri);
  }

  const existing = await User.find({ email: { $in: demoUsers.map((u) => u.email) } });
  if (existing.length > 0 && !fresh) {
    console.log('Seed data already present (use --fresh to rebuild). Exiting.');
    if (ownsConnection) await mongoose.disconnect();
    return;
  }
  if (fresh) {
    await Promise.all([User.deleteMany({}), Charger.deleteMany({}), Booking.deleteMany({})]);
    console.log('Cleared existing data.');
  }

  const users = await User.create(demoUsers);
  const [driver, host, priya] = users;

  const createdChargers = await Charger.create([
    ...chargers.map((c) => ({ ...c, host: host._id, location: { type: 'Point', coordinates: [c.location.lng, c.location.lat] } })),
    ...priyaChargers.map((c) => ({ ...c, host: priya._id, location: { type: 'Point', coordinates: [c.location.lng, c.location.lat] } })),
  ]);

  // Bookings spread across the last 6 months so the charts have shape
  const completed = [
    { charger: 0, date: daysAgo(150), start: '18:00', end: '20:00', kwh: 14, rating: 5, review: 'Easy to find, host was very helpful.' },
    { charger: 1, date: daysAgo(120), start: '10:00', end: '12:00', kwh: 20, rating: 4, review: 'Great location, slight wait.' },
    { charger: 2, date: daysAgo(95), start: '21:00', end: '23:00', kwh: 6, rating: 4, review: 'Slow but cheap, fine overnight.' },
    { charger: 4, date: daysAgo(70), start: '19:00', end: '21:30', kwh: 18, rating: 5, review: 'Quiet street, perfect overnight.' },
    { charger: 5, date: daysAgo(45), start: '12:00', end: '13:30', kwh: 12, rating: 4, review: 'Handy while shopping.' },
    { charger: 0, date: daysAgo(30), start: '17:00', end: '19:00', kwh: 15, rating: 5, review: 'Second time here, still great.' },
    { charger: 10, date: daysAgo(15), start: '09:00', end: '11:00', kwh: 16, rating: 4, review: 'Fast and clean setup.' },
    { charger: 1, date: daysAgo(5), start: '16:00', end: '18:00', kwh: 22, rating: 5, review: 'Reliable, will book again.' },
  ];
  for (const c of completed) {
    const chargerDoc = createdChargers[c.charger];
    const [sh, sm] = c.start.split(':').map(Number);
    const [eh, em] = c.end.split(':').map(Number);
    const durationHours = Math.round(((eh * 60 + em - sh * 60 - sm) / 60) * 10) / 10;
    await Booking.create({
      charger: chargerDoc._id,
      driver: driver._id,
      host: chargerDoc.host,
      date: c.date,
      startTime: c.start,
      endTime: c.end,
      durationHours,
      energyKwh: c.kwh,
      estimatedCost: Math.round(c.kwh * chargerDoc.pricePerKwh * 100) / 100,
      status: 'completed',
      paymentMethod: pick(['upi', 'cash'], c.charger),
      paymentStatus: 'paid',
      rating: c.rating,
      review: c.review,
    });
  }

  // Upcoming bookings the demo host can act on
  const today = daysAgo(0);
  await Booking.create({
    charger: createdChargers[0]._id,
    driver: driver._id,
    host: createdChargers[0].host,
    date: today,
    startTime: '18:30',
    endTime: '20:00',
    durationHours: 1.5,
    energyKwh: 10,
    estimatedCost: Math.round(10 * createdChargers[0].pricePerKwh * 100) / 100,
    status: 'pending',
    paymentMethod: 'upi',
    notes: 'Battery at 9%, need enough to reach home in BTM.',
  });
  await Booking.create({
    charger: createdChargers[10]._id,
    driver: driver._id,
    host: createdChargers[10].host,
    date: daysAgo(-2),
    startTime: '11:00',
    endTime: '13:00',
    durationHours: 2,
    energyKwh: 20,
    estimatedCost: Math.round(20 * createdChargers[10].pricePerKwh * 100) / 100,
    status: 'confirmed',
    paymentMethod: 'upi',
  });

  // A couple of rejected/cancelled entries so the status pie has variety
  await Booking.create({
    charger: createdChargers[3]._id,
    driver: driver._id,
    host: createdChargers[3].host,
    date: daysAgo(20),
    startTime: '08:00',
    endTime: '10:00',
    durationHours: 2,
    energyKwh: 12,
    estimatedCost: Math.round(12 * createdChargers[3].pricePerKwh * 100) / 100,
    status: 'cancelled',
    paymentMethod: 'cash',
    cancelReason: 'Plans changed',
  });

  // Recompute charger rating aggregates from the seeded reviews
  const ratings = await Booking.aggregate([
    { $match: { rating: { $exists: true, $ne: null } } },
    { $group: { _id: '$charger', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  for (const r of ratings) {
    await Charger.findByIdAndUpdate(r._id, {
      ratingAvg: Math.round(r.avg * 10) / 10,
      ratingCount: r.count,
    });
  }

  const counts = {
    users: await User.countDocuments(),
    chargers: await Charger.countDocuments(),
    bookings: await Booking.countDocuments(),
  };
  console.log('Seed complete:', counts);
  console.log('Demo login -> driver: driver@voltshare.in / driver123 | host: host@voltshare.in / host1234');
  if (ownsConnection) await mongoose.disconnect();
}

module.exports = { runSeed, demoUsers };

if (require.main === module) {
  runSeed({ fresh: process.argv.includes('--fresh') }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
