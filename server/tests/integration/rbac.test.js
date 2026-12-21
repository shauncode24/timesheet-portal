import { Types } from 'mongoose';
import request from 'supertest';
import { app } from '../../src/app.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';

beforeAll(startTestDb, 600000);
afterAll(stopTestDb);

const ALL = ['employee', 'manager', 'admin'];
const REVIEWERS = ['manager', 'admin'];
const ADMIN = ['admin'];
const id = new Types.ObjectId().toString();
const date = '2026-03-02';

// Every route, with the roles the spec allows (section 2). Object-level rules, such as
// "only my own entries" and "only my direct reports", are tested with each module.
const ROUTES = [
  ['get', '/dashboard', ALL],
  ['get', `/timesheets/day?date=${date}`, ALL],
  ['get', `/timesheets/week?date=${date}`, ALL],
  ['post', '/timesheets/entries', ALL],
  ['patch', `/timesheets/entries/${id}`, ALL],
  ['delete', `/timesheets/entries/${id}`, ALL],
  ['post', `/timesheets/days/${date}/submit`, ALL],
  ['post', `/timesheets/days/${date}/recall`, ALL],
  ['post', `/timesheets/days/${date}/copy-previous`, ALL],
  ['get', '/projects', ALL],
  ['get', `/projects/${id}`, ALL],
  ['get', `/projects/${id}/tasks`, ALL],
  ['get', '/holidays?year=2026', ALL],
  ['get', '/reports/me/summary', ALL],

  ['get', '/employees', REVIEWERS],
  ['get', '/approvals', REVIEWERS],
  // A manager may only read their own reports, so this one asks about a real report.
  ['get', `/approvals/day?employeeId=:report&date=${date}`, REVIEWERS],
  ['post', '/approvals/approve', REVIEWERS],
  ['post', '/approvals/bulk-approve', REVIEWERS],
  ['post', '/approvals/reject', REVIEWERS],
  ['get', '/reports/monthly?month=2026-03', REVIEWERS],
  ['get', '/reports/employees', REVIEWERS],
  ['get', '/reports/projects', REVIEWERS],
  ['get', '/reports/compliance', REVIEWERS],

  ['post', '/employees', ADMIN],
  ['patch', `/employees/${id}`, ADMIN],
  ['patch', `/employees/${id}/status`, ADMIN],
  ['post', `/employees/${id}/reset-password`, ADMIN],
  ['post', '/projects', ADMIN],
  ['patch', `/projects/${id}`, ADMIN],
  ['put', `/projects/${id}/members`, ADMIN],
  ['post', `/projects/${id}/tasks`, ADMIN],
  ['patch', `/tasks/${id}`, ADMIN],
  ['post', '/holidays', ADMIN],
  ['delete', `/holidays/${id}`, ADMIN],
  ['post', '/approvals/reopen', ADMIN],
  ['get', '/audit-logs', ADMIN],
];

const users = {};
beforeAll(async () => {
  for (const role of ALL) users[role] = await createUser({ role });
  users.report = await createUser({ managerId: users.manager._id });
});

describe.each(ROUTES)('%s /api%s', (method, template, allowed) => {
  const call = () => request(app)[method](`/api${template.replace(':report', users.report.id)}`);
  const denied = ALL.filter((role) => !allowed.includes(role));

  it('needs a login', async () => {
    expect((await call()).status).toBe(401);
  });

  if (denied.length > 0) {
    it.each(denied)('refuses %s', async (role) => {
      const res = await call().set(bearer(users[role]));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  }

  it.each(allowed)('lets %s through to validation and the service', async (role) => {
    const res = await call().set(bearer(users[role])).send({});

    // Anything but 401 or 403 means the role check passed: a bad body or unknown id is 400/404.
    expect([401, 403]).not.toContain(res.status);
    expect(res.status).toBeLessThan(500);
  });
});

describe('a deactivated user holds a valid token but gets nothing', () => {
  it('is refused on every route family', async () => {
    const gone = await createUser({ role: 'admin', isActive: false });

    for (const path of ['/dashboard', '/timesheets/day?date=2026-03-02', '/employees', '/audit-logs']) {
      expect((await request(app).get(`/api${path}`).set(bearer(gone))).status).toBe(401);
    }
  });
});
