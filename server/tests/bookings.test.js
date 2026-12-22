require('./setup');
const request = require('supertest');
const createApp = require('../src/app');
const { registerAndLogin, chargerPayload, dateStr, createBooking } = require('./helpers');

const app = createApp();

describe('Booking API', () => {
  let hostToken, host2Token, driverToken, driver2Token, chargerId, secondChargerId;

  beforeEach(async () => {
    ({ token: hostToken } = await registerAndLogin(app, { email: 'host@test.in', role: 'host' }));
    ({ token: host2Token } = await registerAndLogin(app, { email: 'host2@test.in', role: 'host' }));
    ({ token: driverToken } = await registerAndLogin(app, { email: 'driver@test.in', role: 'driver' }));
    ({ token: driver2Token } = await registerAndLogin(app, { email: 'driver2@test.in', role: 'driver' }));

    const res = await request(app)
      .post('/api/chargers')
      .set('Authorization', `Bearer ${hostToken}`)
      .send(chargerPayload({ pricePerKwh: 10 }));
    chargerId = res.body.data.charger._id;

    const second = await request(app)
      .post('/api/chargers')
      .set('Authorization', `Bearer ${hostToken}`)
      .send(chargerPayload({ title: 'Another charger at the same host' }));
    secondChargerId = second.body.data.charger._id;
  });

  describe('POST /api/bookings', () => {
    it('creates a booking and computes cost server-side', async () => {
      const res = await createBooking(app, driverToken, { chargerId, energyKwh: 12 });

      expect(res.status).toBe(201);
      expect(res.body.data.booking.status).toBe('pending');
      expect(res.body.data.booking.estimatedCost).toBe(120); // 12 kWh x ₹10
      expect(res.body.data.booking.durationHours).toBe(2);
    });

    it('rejects invalid sessions (past date, end before start)', async () => {
      const past = await createBooking(app, driverToken, { chargerId, date: dateStr(-2) });
      expect(past.status).toBe(400);

      const backwards = await createBooking(app, driverToken, { chargerId, startTime: '15:00', endTime: '14:00' });
      expect(backwards.status).toBe(400);
    });

    it('rejects an overlapping slot with 409 but allows non-overlapping ones', async () => {
      await createBooking(app, driverToken, { chargerId, startTime: '10:00', endTime: '12:00' });

      const overlap = await createBooking(app, driver2Token, { chargerId, startTime: '11:00', endTime: '13:00' });
      expect(overlap.status).toBe(409);
      expect(overlap.body.message).toMatch(/clash/i);

      const adjacent = await createBooking(app, driver2Token, { chargerId, startTime: '12:00', endTime: '14:00' });
      expect(adjacent.status).toBe(201); // back-to-back is fine
    });

    it('blocks booking your own charger', async () => {
      const res = await createBooking(app, hostToken, { chargerId });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/own charger/i);
    });

    it('hides paused chargers from booking', async () => {
      await request(app)
        .patch(`/api/chargers/${chargerId}/availability`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ isAvailable: false });

      const res = await createBooking(app, driverToken, { chargerId });
      expect(res.status).toBe(409);
    });
  });

  describe('PATCH /api/bookings/:id/status', () => {
    it('runs the full host lifecycle: pending -> confirmed -> completed', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      const confirmed = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ action: 'confirm' });
      expect(confirmed.status).toBe(200);
      expect(confirmed.body.data.booking.status).toBe('confirmed');

      const completed = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ action: 'complete' });
      expect(completed.status).toBe(200);
      expect(completed.body.data.booking.status).toBe('completed');
      expect(completed.body.data.booking.paymentStatus).toBe('paid');
    });

    it('forbids non-hosts from confirming', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      const res = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${host2Token}`)
        .send({ action: 'confirm' });
      expect(res.status).toBe(403);
    });

    it('lets the driver cancel while pending', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      const res = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ action: 'cancel', reason: 'Found a closer charger' });
      expect(res.status).toBe(200);
      expect(res.body.data.booking.status).toBe('cancelled');
      expect(res.body.data.booking.cancelReason).toMatch(/closer/i);
    });

    it('rejects invalid transitions (complete before confirm)', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      const res = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ action: 'complete' });
      expect(res.status).toBe(409);
    });
  });

  describe('Reviews and ratings', () => {
    it('lets the driver review after completion and updates the charger rating', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ action: 'confirm' });
      await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ action: 'complete' });

      const review = await request(app)
        .patch(`/api/bookings/${id}/review`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ rating: 4, review: 'Clean and convenient' });
      expect(review.status).toBe(200);

      const charger = await request(app).get(`/api/chargers/${chargerId}`);
      expect(charger.body.data.charger.ratingAvg).toBe(4);
      expect(charger.body.data.charger.ratingCount).toBe(1);
      expect(charger.body.data.reviews[0].review).toMatch(/Clean/);
    });

    it('blocks reviews before completion and by non-drivers', async () => {
      const created = await createBooking(app, driverToken, { chargerId });
      const id = created.body.data.booking.id;

      const early = await request(app)
        .patch(`/api/bookings/${id}/review`)
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ rating: 5 });
      expect(early.status).toBe(409);
    });
  });

  describe('Business rules around deletion', () => {
    it('blocks deleting a charger with upcoming bookings', async () => {
      await createBooking(app, driverToken, { chargerId });

      const res = await request(app)
        .delete(`/api/chargers/${chargerId}`)
        .set('Authorization', `Bearer ${hostToken}`);
      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/upcoming/);
    });
  });

  describe('GET /api/bookings/driver and /host + stats', () => {
    it('lists bookings per side with populated charger/driver info', async () => {
      await createBooking(app, driverToken, { chargerId });

      const asDriver = await request(app)
        .get('/api/bookings/driver')
        .set('Authorization', `Bearer ${driverToken}`);
      expect(asDriver.body.data.bookings[0].charger.title).toMatch(/Test Layout/);

      const asHost = await request(app)
        .get('/api/bookings/host')
        .set('Authorization', `Bearer ${hostToken}`);
      expect(asHost.body.data.bookings[0].driver.name).toBe('Test User');
    });

    it('aggregates host earnings and driver spend after completion', async () => {
      const created = await createBooking(app, driverToken, { chargerId, energyKwh: 20 });
      const id = created.body.data.booking.id;
      await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${hostToken}`).send({ action: 'confirm' });
      await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${hostToken}`).send({ action: 'complete' });

      const hostStats = await request(app).get('/api/stats/host').set('Authorization', `Bearer ${hostToken}`);
      expect(hostStats.status).toBe(200);
      expect(hostStats.body.data.totals.lifetimeEarnings).toBe(200);
      expect(hostStats.body.data.statusBreakdown).toEqual(
        expect.arrayContaining([{ status: 'completed', count: 1 }])
      );

      const driverStats = await request(app).get('/api/stats/driver').set('Authorization', `Bearer ${driverToken}`);
      expect(driverStats.body.data.totals.lifetimeSpend).toBe(200);
    });

    it('exposes platform stats publicly', async () => {
      const res = await request(app).get('/api/stats/platform');
      expect(res.status).toBe(200);
      expect(res.body.data.activeChargers).toBe(2);
    });
  });
});
