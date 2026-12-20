import request from 'supertest';
import { app } from '../../src/app.js';
import { AUDIT_ACTIONS } from '../../src/models/AuditLog.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { PASSWORD, bearer, createUser } from '../helpers/factory.js';
import { recentDate, today } from '../helpers/timesheet.js';

let admin;

const call = (method, path, body, as = admin) =>
  request(app)[method](`/api${path}`).set(bearer(as)).send(body);

const ok = async (...args) => {
  const res = await call(...args);
  expect(res.body).toMatchObject({ success: true });
  return res.body.data;
};

// Every action of spec section 4.10, performed through the API.
async function performEveryAction() {
  await request(app)
    .post('/api/auth/login')
    .send({ email: admin.email, password: `${PASSWORD}-wrong` });

  const employee = await ok('post', '/employees', {
    employeeCode: 'AUD-1',
    name: 'Audited Person',
    email: 'audited@example.com',
    password: 'Welcome123',
  });
  await ok('patch', `/employees/${employee._id}`, { department: 'QA' });
  await ok('patch', `/employees/${employee._id}/status`, { isActive: false });
  await ok('patch', `/employees/${employee._id}/status`, { isActive: true });
  await ok('post', `/employees/${employee._id}/reset-password`);

  const project = await ok('post', '/projects', {
    code: 'AUD',
    name: 'Audit',
    startDate: '2020-01-01',
  });
  await ok('patch', `/projects/${project._id}`, { name: 'Audited' });
  const worker = await createUser();
  await ok('put', `/projects/${project._id}/members`, { employeeIds: [worker.id] });
  const task = await ok('post', `/projects/${project._id}/tasks`, { name: 'Work' });
  await ok('patch', `/tasks/${task._id}`, { name: 'Real work' });

  const holiday = await ok('post', '/holidays', { date: '2020-01-01', name: 'Old holiday' });
  await ok('delete', `/holidays/${holiday._id}`);

  const workDate = recentDate();
  const entry = { workDate, projectId: project._id, taskId: task._id, minutes: 480 };
  const first = await ok('post', '/timesheets/entries', entry, worker);
  await ok('delete', `/timesheets/entries/${first._id}`, undefined, worker);
  const second = await ok('post', '/timesheets/entries', entry, worker);
  await ok('patch', `/timesheets/entries/${second._id}`, { note: 'Edited' }, worker);

  const submit = () => ok('post', `/timesheets/days/${workDate}/submit`, undefined, worker);
  const day = { employeeId: worker.id, workDate };
  await submit();
  await ok('post', `/timesheets/days/${workDate}/recall`, undefined, worker);
  await submit();
  await ok('post', '/approvals/reject', { ...day, comment: 'Please fix' });
  await submit();
  await ok('post', '/approvals/approve', day);
  await ok('post', '/approvals/reopen', { ...day, reason: 'Wrong hours' });
}

beforeAll(async () => {
  await startTestDb();
  admin = await createUser({ role: 'admin', name: 'Auditor' });
  await performEveryAction();
}, 600000);
afterAll(stopTestDb);

const logs = async (query = '') => (await call('get', `/audit-logs?limit=100${query}`)).body;

describe('audit log viewer', () => {
  it('shows every audited action', async () => {
    const { data } = await logs();

    const seen = new Set(data.map((record) => record.action));
    expect([...seen].sort()).toEqual([...AUDIT_ACTIONS].sort());
  });

  it('names the actor and subject, newest first, without password data', async () => {
    const { data } = await logs();

    expect(data[0]).toMatchObject({
      action: 'day.reopened',
      actor: 'Auditor',
      reason: 'Wrong hours',
      before: { status: 'approved' },
    });
    expect(data[0].subject).toEqual(expect.any(String));
    expect(JSON.stringify(data)).not.toMatch(/password"|passwordHash/i);
  });

  it('filters by action, entity type and actor, and paginates', async () => {
    expect((await logs('&action=holiday.deleted')).meta.total).toBe(1);
    const days = await logs('&entityType=DayTimesheet');
    expect(days.data.every((record) => record.entityType === 'DayTimesheet')).toBe(true);
    expect((await logs(`&actorId=${admin.id}&action=entry.created`)).meta.total).toBe(0);

    const page = (await call('get', '/audit-logs?limit=2&page=2')).body;
    expect(page.data).toHaveLength(2);
    expect(page.meta.total).toBeGreaterThan(20);
  });

  it('filters by whole days in the organisation timezone', async () => {
    const all = (await logs()).meta.total;

    expect((await logs(`&from=${today()}&to=${today()}`)).meta.total).toBe(all);
    expect((await logs('&to=2020-01-01')).meta.total).toBe(0);
  });

  it('is admin only and cannot be changed', async () => {
    const manager = await createUser({ role: 'manager' });

    expect((await call('get', '/audit-logs', undefined, manager)).status).toBe(403);
    expect((await call('delete', '/audit-logs')).status).toBe(404);
  });
});
