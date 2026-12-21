import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';
import { createProject, createTasks, dayOf, recentDate } from '../helpers/timesheet.js';

beforeAll(async () => {
  await startTestDb();
  await DayTimesheet.init();
}, 600000);
afterAll(stopTestDb);

const api = (user, path) => request(app).post(`/api/timesheets${path}`).set(bearer(user));
const submit = (user, date) => api(user, `/days/${date}/submit`);
const recall = (user, date) => api(user, `/days/${date}/recall`);

// An employee with one entry of the given length on the given date.
async function employeeWith(minutes, date) {
  const user = await createUser();
  const { project, task } = await createProject([user]);
  const res = await api(user, '/entries').send({
    workDate: date,
    projectId: project.id,
    taskId: task.id,
    minutes,
  });
  expect(res.status).toBe(201);
  return { user, project };
}

describe('submit', () => {
  const working = recentDate();

  // BR-04 (changed): 8 to 10 hours is only a warning in the app, never a rule.
  it('accepts a working day under 8 hours, at 8 and over 10', async () => {
    const short = await employeeWith(465, working);
    const res = await submit(short.user, working);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'submitted', totalMinutes: 465 });

    const full = await employeeWith(480, working);
    expect((await submit(full.user, working)).status).toBe(200);

    const long = await employeeWith(600, working);
    const extra = await createTasks(long.project, 1);
    const more = await api(long.user, '/entries').send({
      workDate: working,
      projectId: long.project.id,
      taskId: extra[0].id,
      minutes: 120,
    });
    expect(more.status).toBe(201);
    const over = await submit(long.user, working);
    expect(over.status).toBe(200);
    expect(over.body.data).toMatchObject({ status: 'submitted', totalMinutes: 720 });
  });

  it('accepts any hours on a weekend', async () => {
    const weekend = recentDate({ weekend: true });
    const { user } = await employeeWith(15, weekend);

    expect((await submit(user, weekend)).status).toBe(200);
  });

  it('accepts any hours on a holiday', async () => {
    const holiday = recentDate({ skip: 1 });
    await Holiday.create({ date: holiday, name: 'Test holiday' });
    const { user } = await employeeWith(60, holiday);

    expect((await submit(user, holiday)).status).toBe(200);
  });

  it('rejects an empty day, even at a weekend', async () => {
    const res = await submit(await createUser(), recentDate({ weekend: true }));

    expect(res.body.error.code).toBe('MIN_HOURS_NOT_MET');
  });

  it('is safe to double submit and locks the day', async () => {
    const { user, project } = await employeeWith(480, working);
    const [first] = await createTasks(project, 1);

    const results = await Promise.all([submit(user, working), submit(user, working)]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await AuditLog.countDocuments({ action: 'day.submitted', actorId: user._id })).toBe(1);

    const added = await api(user, '/entries').send({
      workDate: working,
      projectId: project.id,
      taskId: first.id,
      minutes: 15,
    });
    expect(added.body.error.code).toBe('DAY_LOCKED');
  });

  it('cannot submit an approved day', async () => {
    const { user } = await employeeWith(480, working);
    await DayTimesheet.updateOne({ employeeId: user._id }, { status: 'approved' });

    expect((await submit(user, working)).body.error.code).toBe('DAY_LOCKED');
  });
});

describe('recall', () => {
  const working = recentDate();

  it('returns a submitted day to draft', async () => {
    const { user } = await employeeWith(480, working);
    await submit(user, working);

    const res = await recall(user, working);

    expect(res.body.data.status).toBe('draft');
    expect((await dayOf(user, working)).submittedAt).toBeNull();
  });

  it.each(['draft', 'approved', 'rejected'])('is not allowed from %s', async (status) => {
    const { user } = await employeeWith(480, working);
    await DayTimesheet.updateOne({ employeeId: user._id }, { status });

    expect((await recall(user, working)).body.error.code).toBe('INVALID_TRANSITION');
  });
});
