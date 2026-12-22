require('./setup');
const request = require('supertest');
const createApp = require('../src/app');
const { registerAndLogin, chargerPayload } = require('./helpers');

const app = createApp();

describe('Charger API', () => {
  let hostToken, host2Token, driverToken, chargerId;

  beforeEach(async () => {
    ({ token: hostToken } = await registerAndLogin(app, { email: 'host1@test.in', role: 'host' }));
    ({ token: host2Token } = await registerAndLogin(app, { email: 'host2@test.in', role: 'host' }));
    ({ token: driverToken } = await registerAndLogin(app, { email: 'driver@test.in', role: 'driver' }));

    const res = await request(app)
      .post('/api/chargers')
      .set('Authorization', `Bearer ${hostToken}`)
      .send(chargerPayload());
    chargerId = res.body.data.charger._id;
  });

  describe('POST /api/chargers', () => {
    it('lets a host create a charger', async () => {
      const res = await request(app)
        .post('/api/chargers')
        .set('Authorization', `Bearer ${hostToken}`)
        .send(chargerPayload({ title: 'Second charger in Jayanagar' }));

      expect(res.status).toBe(201);
      expect(res.body.data.charger.location.coordinates).toEqual([77.6163, 12.9345]); // stored as [lng, lat]
    });

    it('forbids drivers and anonymous users', async () => {
      const driverRes = await request(app)
        .post('/api/chargers')
        .set('Authorization', `Bearer ${driverToken}`)
        .send(chargerPayload());
      expect(driverRes.status).toBe(403);

      const anonRes = await request(app).post('/api/chargers').send(chargerPayload());
      expect(anonRes.status).toBe(401);
    });

    it('returns 400 with field errors for bad input', async () => {
      const res = await request(app)
        .post('/api/chargers')
        .set('Authorization', `Bearer ${hostToken}`)
        .send(chargerPayload({ pricePerKwh: 500, connectorType: 'Banana plug' }));

      expect(res.status).toBe(400);
      const fields = res.body.errors.map((e) => e.field);
      expect(fields).toEqual(expect.arrayContaining(['pricePerKwh', 'connectorType']));
    });
  });

  describe('GET /api/chargers (search)', () => {
    it('lists available chargers publicly with pagination meta', async () => {
      const res = await request(app).get('/api/chargers');
      expect(res.status).toBe(200);
      expect(res.body.data.pagination.total).toBe(1);
      expect(res.body.data.searchMode).toBe('browse');
    });

    it('filters by city and connector type', async () => {
      await request(app)
        .post('/api/chargers')
        .set('Authorization', `Bearer ${hostToken}`)
        .send(chargerPayload({ connectorType: 'CCS2', address: { line1: 'X', city: 'Mysuru', state: 'Karnataka', pincode: '570001' } }));

      const cityRes = await request(app).get('/api/chargers?city=mysuru');
      expect(cityRes.body.data.pagination.total).toBe(1);

      const connRes = await request(app).get('/api/chargers?connectorType=CCS2');
      expect(connRes.body.data.pagination.total).toBe(1);
    });

    it('sorts geo results by real distance and respects the radius', async () => {
      // Far charger ~11 km north of the base location
      await request(app)
        .post('/api/chargers')
        .set('Authorization', `Bearer ${hostToken}`)
        .send(chargerPayload({
          title: 'Far charger near Hebbal',
          location: { lat: 13.0358, lng: 77.597 },
          address: { line1: 'Hebbal', city: 'Bengaluru', state: 'Karnataka', pincode: '560024' },
        }));

      const res = await request(app)
        .get('/api/chargers?lat=12.93&lng=77.61&radiusKm=20');
      const titles = res.body.data.chargers.map((c) => c.title);

      expect(res.body.data.searchMode).toBe('geo');
      expect(titles[0]).toMatch(/Test Layout/); // nearest first
      expect(res.body.data.chargers[0].distanceKm).toBeLessThan(res.body.data.chargers[1].distanceKm);

      const narrow = await request(app).get('/api/chargers?lat=12.93&lng=77.61&radiusKm=5');
      expect(narrow.body.data.pagination.total).toBe(1); // far one filtered out
    });
  });

  describe('GET /api/chargers/:id', () => {
    it('returns the charger with host info and empty reviews', async () => {
      const res = await request(app).get(`/api/chargers/${chargerId}`);
      expect(res.status).toBe(200);
      expect(res.body.data.charger.title).toMatch(/Test Layout/);
      expect(res.body.data.charger.host.name).toBe('Test User');
      expect(res.body.data.reviews).toEqual([]);
    });

    it('returns 404 for an unknown id', async () => {
      const res = await request(app).get('/api/chargers/507f1f77bcf86cd799439011');
      expect(res.status).toBe(404);
    });
  });

  describe('PUT / DELETE /api/chargers/:id', () => {
    it('lets the owner update but forbids other hosts', async () => {
      const ok = await request(app)
        .put(`/api/chargers/${chargerId}`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send(chargerPayload({ pricePerKwh: 16 }));
      expect(ok.status).toBe(200);
      expect(ok.body.data.charger.pricePerKwh).toBe(16);

      const forbidden = await request(app)
        .put(`/api/chargers/${chargerId}`)
        .set('Authorization', `Bearer ${host2Token}`)
        .send(chargerPayload());
      expect(forbidden.status).toBe(403);
    });

    it('toggles availability without deleting the listing', async () => {
      const res = await request(app)
        .patch(`/api/chargers/${chargerId}/availability`)
        .set('Authorization', `Bearer ${hostToken}`)
        .send({ isAvailable: false });
      expect(res.status).toBe(200);
      expect(res.body.data.charger.isAvailable).toBe(false);

      const list = await request(app).get('/api/chargers');
      expect(list.body.data.pagination.total).toBe(0); // paused listings are hidden
    });

    it('deletes a charger that has no active bookings', async () => {
      const res = await request(app)
        .delete(`/api/chargers/${chargerId}`)
        .set('Authorization', `Bearer ${hostToken}`);
      expect(res.status).toBe(200);
    });
  });
});
