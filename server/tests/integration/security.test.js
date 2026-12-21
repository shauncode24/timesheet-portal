import request from 'supertest';
import { app } from '../../src/app.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';

beforeAll(startTestDb, 600000);
afterAll(stopTestDb);

describe('security headers and limits (spec 13)', () => {
  it('sets helmet headers and does not advertise Express', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the configured client origin and nobody else', async () => {
    const allowed = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    const other = await request(app).get('/api/health').set('Origin', 'https://evil.example');

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects a body over the 100 kb limit', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@example.com', password: 'x'.repeat(150 * 1024) });

    expect(res.status).toBe(413);
  });
});

describe('NoSQL injection', () => {
  it('does not let an operator object stand in for the login email', async () => {
    await createUser({ email: 'victim@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: { $gt: '' } });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('does not let an operator object stand in for a query-string filter', async () => {
    const admin = await createUser({ role: 'admin' });

    const res = await request(app).get('/api/employees').query('search[$ne]=x').set(bearer(admin));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
