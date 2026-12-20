/** Small helpers shared by the test files. */
const request = require('supertest');

/** Registers a user and returns { token, user }. */
async function registerAndLogin(app, { name = 'Test User', email, password = 'passw0rd1', role = 'driver' }) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password, role });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { token: res.body.data.token, user: res.body.data.user };
}

/** A valid charger payload; pass overrides to tweak individual fields. */
function chargerPayload(overrides = {}) {
  return {
    title: '7.4 kW Home Charger – Test Layout',
    description: 'Covered parking spot, available evenings.',
    location: { lat: 12.9345, lng: 77.6163 },
    address: { line1: '5th Block, Test Layout', city: 'Bengaluru', state: 'Karnataka', pincode: '560095' },
    connectorType: 'Type 2',
    powerKW: 7.4,
    pricePerKwh: 14,
    amenities: ['Covered Parking', '24x7 Access'],
    ...overrides,
  };
}

/** YYYY-MM-DD of `offsetDays` from today (UTC, matches server validation). */
function dateStr(offsetDays = 1) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

/** Creates a booking through the API and returns the response body. */
async function createBooking(app, token, { chargerId, date = dateStr(1), startTime = '10:00', endTime = '12:00', energyKwh = 10, paymentMethod = 'upi' } = {}) {
  return request(app).post('/api/bookings').set('Authorization', `Bearer ${token}`).send({
    chargerId,
    date,
    startTime,
    endTime,
    energyKwh,
    paymentMethod,
  });
}

module.exports = { registerAndLogin, chargerPayload, dateStr, createBooking };
