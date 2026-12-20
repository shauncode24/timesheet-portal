import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { Holiday } from '../../src/models/Holiday.js';
import { getDayTypeLookup } from '../../src/services/holiday.service.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';

let admin;
let employee;

beforeAll(async () => {
  await startTestDb();
  await Holiday.init();
  admin = await createUser({ role: 'admin' });
  employee = await createUser();
}, 600000);
afterAll(stopTestDb);

const api = (user, method, path) => request(app)[method](`/api/holidays${path}`).set(bearer(user));

describe('holidays', () => {
  // 2026-12-25 is a Friday.
  const christmas = { date: '2026-12-25', name: 'Christmas' };

  it('changes the day type when added, and back when deleted', async () => {
    expect((await getDayTypeLookup([christmas.date]))(christmas.date)).toBe('working');

    const created = await api(admin, 'post', '').send(christmas);
    expect(created.status).toBe(201);
    expect((await getDayTypeLookup([christmas.date]))(christmas.date)).toBe('holiday');

    await api(admin, 'delete', `/${created.body.data._id}`);
    expect((await getDayTypeLookup([christmas.date]))(christmas.date)).toBe('working');
    expect(await AuditLog.countDocuments({ entityType: 'Holiday' })).toBe(2);
  });

  it('lists one year, for any role, and rejects a duplicate date', async () => {
    await api(admin, 'post', '').send(christmas);
    await api(admin, 'post', '').send({ date: '2027-01-26', name: 'Republic Day' });

    const res = await api(employee, 'get', '?year=2026');
    expect(res.body.data.map((holiday) => holiday.date)).toEqual([christmas.date]);

    const duplicate = await api(admin, 'post', '').send(christmas);
    expect(duplicate.body.error.code).toBe('DUPLICATE_KEY');
  });

  it('rejects an impossible date and a non-admin', async () => {
    const bad = await api(admin, 'post', '').send({ date: '2026-02-31', name: 'Nope' });
    expect(bad.status).toBe(400);

    expect((await api(employee, 'post', '').send(christmas)).status).toBe(403);
    expect((await api(employee, 'delete', '/0123456789abcdef01234567')).status).toBe(403);
  });
});
