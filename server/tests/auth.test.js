require('./setup');
const request = require('supertest');
const createApp = require('../src/app');

const app = createApp();

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('creates a driver account and returns a token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Ashok Kumar', email: 'ashok@test.in', password: 'passw0rd1', role: 'driver' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({ name: 'Ashok Kumar', email: 'ashok@test.in', role: 'driver' });
      expect(res.body.data.user.password).toBeUndefined(); // hash never leaks
    });

    it('rejects an invalid payload with per-field errors', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: 'short', role: 'pilot' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      const fields = res.body.errors.map((e) => e.field);
      expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password', 'role']));
    });

    it('rejects duplicate emails with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'First', email: 'dup@test.in', password: 'passw0rd1', role: 'driver' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Second', email: 'DUP@test.in', password: 'passw0rd1', role: 'host' });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already/i);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Login User', email: 'login@test.in', password: 'passw0rd1', role: 'host' });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.in', password: 'passw0rd1' });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('host');
      expect(res.body.data.token).toEqual(expect.any(String));
    });

    it('rejects a wrong password with 401', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Login User', email: 'wrong@test.in', password: 'passw0rd1', role: 'driver' });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'wrong@test.in', password: 'wrongpass9' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user for a valid token', async () => {
      const { token } = await require('./helpers').registerAndLogin(app, {
        email: 'me@test.in',
        role: 'driver',
      });

      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('me@test.in');
    });

    it('rejects missing and invalid tokens', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.real.token');
      expect(badToken.status).toBe(401);
    });
  });
});
