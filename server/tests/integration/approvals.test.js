import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';
import { createProject, recentDate } from '../helpers/timesheet.js';

beforeAll(async () => {
  await startTestDb();
  await DayTimesheet.init();
}, 600000);
afterAll(stopTestDb);

const workDate = recentDate();
let admin;
let manager;
let otherManager;
let employee;
let entryId;

const call = (user, method, path) => request(app)[method](`/api${path}`).set(bearer(user));
const review = (user, action, body = {}, employeeId = employee.id) =>
  call(user, 'post', `/approvals/${action}`).send({ employeeId, workDate, ...body });
const submit = (user = employee) => call(user, 'post', `/timesheets/days/${workDate}/submit`);
const status = async () => (await DayTimesheet.findOne({ employeeId: employee._id })).status;

async function logFullDay(user) {
  const { project, task } = await createProject([user]);
  const res = await call(user, 'post', '/timesheets/entries').send({
    workDate,
    projectId: project.id,
    taskId: task.id,
    minutes: 480,
  });
  await submit(user);
  return res.body.data._id;
}

beforeEach(async () => {
  await DayTimesheet.deleteMany({});
  admin = await createUser({ role: 'admin' });
  manager = await createUser({ role: 'manager' });
  otherManager = await createUser({ role: 'manager' });
  employee = await createUser({ managerId: manager._id });
  entryId = await logFullDay(employee);
});

describe('queue', () => {
  it('shows a manager only direct reports, and an admin everyone but themself', async () => {
    await logFullDay(admin);

    const mine = await call(manager, 'get', '/approvals');
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0]).toMatchObject({
      employee: { name: employee.name },
      totalMinutes: 480,
      status: 'submitted',
    });
    expect((await call(otherManager, 'get', '/approvals')).body.meta.total).toBe(0);
    expect((await call(admin, 'get', '/approvals')).body.meta.total).toBe(1);
  });

  it('filters by date and refuses another manager’s report', async () => {
    const outside = await call(manager, 'get', '/approvals?from=2000-01-01&to=2000-12-31');
    expect(outside.body.data).toEqual([]);

    for (const path of [
      `/approvals?employeeId=${employee.id}`,
      `/approvals/day?employeeId=${employee.id}&date=${workDate}`,
    ]) {
      expect((await call(otherManager, 'get', path)).status).toBe(403);
      expect((await call(manager, 'get', path)).status).toBe(200);
    }
  });

  it('is closed to employees', async () => {
    expect((await call(employee, 'get', '/approvals')).status).toBe(403);
    expect((await review(employee, 'approve')).status).toBe(403);
  });
});

describe('approve and reject', () => {
  it('runs reject, edit, resubmit, approve end to end', async () => {
    const noComment = await review(manager, 'reject');
    expect(noComment.status).toBe(400);
    // BR-12: the 5 to 500 character limits are tested in businessRules.test.js.
    expect((await review(manager, 'reject', { comment: 'no' })).status).toBe(400);

    const rejected = await review(manager, 'reject', { comment: 'Add a note please' });
    expect(rejected.body.data.status).toBe('rejected');
    const seen = await call(employee, 'get', `/timesheets/day?date=${workDate}`);
    expect(seen.body.data).toMatchObject({
      reviewComment: 'Add a note please',
      reviewedBy: manager.name,
    });

    const edit = await call(employee, 'patch', `/timesheets/entries/${entryId}`).send({
      note: 'Done',
    });
    expect(edit.status).toBe(200);
    expect((await submit()).body.data.reviewComment).toBeNull();

    expect((await review(manager, 'approve')).body.data.status).toBe('approved');
    const locked = await call(employee, 'delete', `/timesheets/entries/${entryId}`);
    expect(locked.body.error.code).toBe('DAY_LOCKED');

    for (const action of ['day.submitted', 'day.rejected', 'day.approved']) {
      expect(await AuditLog.exists({ action, subjectEmployeeId: employee._id })).toBeTruthy();
    }
  });

  it('blocks self-approval, even for an admin (BR-13)', async () => {
    await logFullDay(admin);

    const res = await review(admin, 'approve', {}, admin.id);

    expect(res.status).toBe(403);
  });

  it('blocks a manager who is not the direct manager, but not an admin', async () => {
    expect((await review(otherManager, 'approve')).status).toBe(403);
    expect((await review(admin, 'approve')).status).toBe(200);
  });

  it('gives one success when two reviewers act at once', async () => {
    const results = await Promise.all([
      review(manager, 'approve'),
      review(admin, 'reject', { comment: 'Wrong project' }),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(results.find((res) => res.status === 409).body.error.code).toBe('INVALID_TRANSITION');
    expect(
      await AuditLog.countDocuments({
        action: { $in: ['day.approved', 'day.rejected'] },
        subjectEmployeeId: employee._id,
      }),
    ).toBe(1);
  });

  it('returns 404 for a date with no timesheet', async () => {
    const res = await call(manager, 'post', '/approvals/approve').send({
      employeeId: employee.id,
      workDate: '2020-01-01',
    });

    expect(res.status).toBe(404);
  });
});

describe('reopen', () => {
  const reason = { reason: 'Wrong hours recorded' };

  it('lets only an admin return an approved day to draft, with a reason', async () => {
    await review(manager, 'approve');

    expect((await review(manager, 'reopen', reason)).status).toBe(403);
    expect((await review(admin, 'reopen')).status).toBe(400);
    expect((await review(admin, 'reopen', reason)).body.data.status).toBe('draft');
    expect(await status()).toBe('draft');
  });

  it('is not allowed for a day that is not approved', async () => {
    expect((await review(admin, 'reopen', reason)).body.error.code).toBe('INVALID_TRANSITION');
  });
});

describe('bulk approve', () => {
  const bulk = (user, ids) =>
    call(user, 'post', '/approvals/bulk-approve').send({
      items: ids.map((employeeId) => ({ employeeId, workDate })),
    });

  it('applies the single-approve rules to each item and reports failures', async () => {
    const second = await createUser({ managerId: manager._id });
    await logFullDay(second);
    const stranger = await createUser({ managerId: otherManager._id });
    await logFullDay(stranger);
    await logFullDay(manager);
    const empty = await createUser({ managerId: manager._id });

    const res = await bulk(manager, [
      employee.id,
      stranger.id,
      manager.id,
      second.id,
      empty.id,
      employee.id,
    ]);

    expect(res.status).toBe(200);
    expect(res.body.data.results.map((item) => item.code ?? 'ok')).toEqual([
      'ok',
      'FORBIDDEN',
      'FORBIDDEN',
      'ok',
      'NOT_FOUND',
      'INVALID_TRANSITION',
    ]);
    expect(await DayTimesheet.countDocuments({ status: 'approved' })).toBe(2);
    expect(
      await AuditLog.countDocuments({ action: 'day.approved', actorId: manager._id }),
    ).toBe(2);
  });

  it('is closed to employees and rejects an empty list', async () => {
    expect((await bulk(employee, [employee.id])).status).toBe(403);
    expect((await bulk(manager, [])).status).toBe(400);
  });
});
