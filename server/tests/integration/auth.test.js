import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { authenticate } from '../../src/middleware/authenticate.js';
import { authorize } from '../../src/middleware/authorize.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { LOGIN_LIMIT } from '../../src/middleware/rateLimiter.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { User } from '../../src/models/User.js';
import { FIRST_ADMIN, seedFirstAdmin } from '../../src/scripts/firstAdmin.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { PASSWORD, bearer, createUser } from '../helpers/factory.js';

beforeAll(startTestDb, 600000);
afterAll(stopTestDb);

const protectedApp = express();
protectedApp.get('/any', authenticate, (req, res) => res.json({ ok: true }));
protectedApp.get('/admin', authenticate, authorize('admin'), (req, res) => res.json({ ok: true }));
protectedApp.use(errorHandler);

const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });

describe('login', () => {
  it('returns a token and the profile without the password hash', async () => {
    const user = await createUser();

    const res = await login(user.email.toUpperCase(), PASSWORD);

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe(user.email);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect((await User.findById(user._id)).lastLoginAt).toBeDefined();
  });

  it('gives the same answer for a wrong password, unknown email and inactive user (BR-14)', async () => {
    const user = await createUser();
    const inactive = await createUser({ isActive: false });

    const responses = [
      await login(user.email, 'wrong-password-1'),
      await login('nobody@example.com', PASSWORD),
      await login(inactive.email, PASSWORD),
    ];

    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.error).toEqual(responses[0].body.error);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    }
    expect(await AuditLog.countDocuments({ action: 'login_failed' })).toBe(3);
  });
});

describe('tokens and roles', () => {
  it('rejects missing, malformed and expired tokens', async () => {
    const user = await createUser();
    const expired = jwt.sign({ sub: String(user._id), exp: 1 }, env.JWT_SECRET);

    for (const header of [undefined, 'Bearer nonsense', `Bearer ${expired}`]) {
      const req = request(protectedApp).get('/any');
      const res = await (header ? req.set('Authorization', header) : req);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('stops accepting the token of a deactivated user (BR-14)', async () => {
    const user = await createUser();
    const headers = bearer(user);
    await User.updateOne({ _id: user._id }, { isActive: false });

    const res = await request(app).get('/api/auth/me').set(headers);

    expect(res.status).toBe(401);
  });

  it('returns 403 for an insufficient role, using the current role', async () => {
    const user = await createUser({ role: 'admin' });
    const headers = bearer(user);
    expect((await request(protectedApp).get('/admin').set(headers)).status).toBe(200);

    await User.updateOne({ _id: user._id }, { role: 'employee' });
    const res = await request(protectedApp).get('/admin').set(headers);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('forced password change (BR-19)', () => {
  const change = (user, currentPassword, newPassword) =>
    request(app)
      .post('/api/auth/change-password')
      .set(bearer(user))
      .send({ currentPassword, newPassword });

  it('allows only me and change-password until the password is changed', async () => {
    const user = await createUser({ mustChangePassword: true });

    const blocked = await request(protectedApp).get('/any').set(bearer(user));
    expect(blocked.status).toBe(401);
    expect(blocked.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');
    expect((await request(app).get('/api/auth/me').set(bearer(user))).status).toBe(200);

    const res = await change(user, PASSWORD, 'BrandNew123');

    expect(res.status).toBe(200);
    expect(res.body.data.mustChangePassword).toBe(false);
    expect((await request(protectedApp).get('/any').set(bearer(user))).status).toBe(200);
  });

  it.each([
    ['a wrong current password', 'wrong-pass-1', 'BrandNew123', 'currentPassword'],
    ['an unchanged password', PASSWORD, PASSWORD, 'newPassword'],
    ['a password without a digit', PASSWORD, 'onlyletters', 'newPassword'],
    ['a short password', PASSWORD, 'a1b2', 'newPassword'],
  ])('rejects %s', async (name, currentPassword, newPassword, field) => {
    const res = await change(await createUser(), currentPassword, newPassword);

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe(field);
  });
});

describe('first admin seed', () => {
  it('creates one admin and is safe to run again', async () => {
    await User.deleteMany({ role: 'admin' });

    expect(await seedFirstAdmin()).toBe(true);
    expect(await seedFirstAdmin()).toBe(false);

    const admin = await User.findOne({ email: FIRST_ADMIN.email });
    expect(admin).toMatchObject({ role: 'admin', mustChangePassword: true });
  });
});

// Last, because it exhausts the limit for this test file's address.
describe('rate limit', () => {
  it('returns 429 after too many attempts', async () => {
    let res;
    for (let attempt = 0; attempt <= LOGIN_LIMIT; attempt += 1) {
      res = await login('nobody@example.com', 'wrong-password-1');
    }

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
