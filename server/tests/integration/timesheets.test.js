import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { addDays } from '../../src/utils/dateUtils.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';
import {
  createProject,
  createTasks,
  dayOf,
  entrySum,
  recentDate,
  today,
} from '../helpers/timesheet.js';

beforeAll(async () => {
  await startTestDb();
  await Promise.all([DayTimesheet, TimesheetEntry, Project, Task].map((model) => model.init()));
}, 600000);
afterAll(stopTestDb);

const api = (user, method, path) =>
  request(app)[method](`/api/timesheets${path}`).set(bearer(user));

const workDate = recentDate();
let user;
let project;
let tasks;

// A fresh employee per test, so days never leak between tests.
beforeEach(async () => {
  user = await createUser();
  ({ project } = await createProject([user]));
  tasks = await createTasks(project, 4);
});

const add = (overrides = {}, as = user) =>
  api(as, 'post', '/entries').send({
    workDate,
    projectId: project.id,
    taskId: tasks[0].id,
    minutes: 60,
    ...overrides,
  });

const expectTotal = async (total, date = workDate) => {
  expect((await dayOf(user, date))?.totalMinutes ?? 0).toBe(total);
  expect(await entrySum(user, date)).toBe(total);
};

describe('create, edit, delete', () => {
  it('keeps the day total equal to the entries, and audits each change', async () => {
    const created = await add({ minutes: 120, note: ' first ' });
    expect(created.status).toBe(201);
    expect(created.body.data.note).toBe('first');
    await add({ taskId: tasks[1].id });
    await expectTotal(180);

    const { _id } = created.body.data;
    expect((await api(user, 'patch', `/entries/${_id}`).send({ minutes: 240 })).status).toBe(200);
    await expectTotal(300);
    await api(user, 'patch', `/entries/${_id}`).send({ minutes: 30, note: '' });
    await expectTotal(90);

    expect((await api(user, 'delete', `/entries/${_id}`)).status).toBe(200);
    await expectTotal(60);

    const actions = (await AuditLog.find({ subjectEmployeeId: user._id })).map((a) => a.action);
    expect(actions.sort()).toEqual(
      ['entry.created', 'entry.created', 'entry.deleted', 'entry.updated', 'entry.updated'].sort(),
    );
  });

  it('returns the day with entry names, and a week with totals and day types', async () => {
    await add({ minutes: 90 });

    const day = await api(user, 'get', `/day?date=${workDate}`);
    expect(day.body.data).toMatchObject({ status: 'draft', totalMinutes: 90, dateError: null });
    expect(day.body.data.entries[0]).toMatchObject({
      project: { code: project.code },
      task: { name: 'Task 1' },
    });

    const week = await api(user, 'get', `/week?start=${addDays(workDate, -3)}`);
    expect(week.body.data).toHaveLength(7);
    expect(week.body.data[3]).toMatchObject({ date: workDate, totalMinutes: 90 });
  });

  it('gives an empty draft for a date with no record', async () => {
    const res = await api(user, 'get', `/day?date=${addDays(today(), 1)}`);

    expect(res.body.data).toMatchObject({ status: 'draft', totalMinutes: 0, entries: [] });
    expect(res.body.data.dateError.code).toBe('DATE_IN_FUTURE');
  });
});

describe('rules', () => {
  it.each([0, 10, 20, 615, 60.5])('rejects %p minutes (BR-02)', async (minutes) => {
    const res = await add({ minutes });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('minutes');
  });

  it('rejects future and too old dates (BR-06, BR-07)', async () => {
    const future = await add({ workDate: addDays(today(), 1) });
    const old = await add({ workDate: addDays(today(), -15) });

    expect(future.body.error.code).toBe('DATE_IN_FUTURE');
    expect(old.body.error.code).toBe('DATE_TOO_OLD');
    expect((await add({ workDate: today() })).status).toBe(201);
    expect((await add({ workDate: addDays(today(), -14) })).status).toBe(201);
  });

  it('requires membership, an active project and an active task of it (BR-08)', async () => {
    const other = await createUser();
    expect((await add({}, other)).body.error.code).toBe('PROJECT_NOT_ASSIGNED');

    const { task: foreignTask } = await createProject([user]);
    expect((await add({ taskId: foreignTask.id })).body.error.details[0].field).toBe('taskId');

    await Task.updateOne({ _id: tasks[0]._id }, { isActive: false });
    expect((await add()).body.error.details[0].field).toBe('taskId');

    await Project.updateOne({ _id: project._id }, { status: 'on_hold' });
    expect((await add()).body.error.details[0].field).toBe('projectId');
    await expectTotal(0);
  });

  it('keeps the date inside the project window (BR-17)', async () => {
    await Project.updateOne({ _id: project._id }, { startDate: today() });
    expect((await add()).body.error.code).toBe('DATE_OUTSIDE_PROJECT');

    await Project.updateOne(
      { _id: project._id },
      { startDate: '2020-01-01', endDate: addDays(workDate, -1) },
    );
    expect((await add()).body.error.code).toBe('DATE_OUTSIDE_PROJECT');
  });

  it('rejects a duplicate and gives the reserved minutes back (BR-09)', async () => {
    await add();

    const res = await add();

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_ENTRY');
    await expectTotal(60);
  });

  // BR-03 (changed): 10 hours is only a warning, so the day holds up to 24 hours.
  it('accepts more than 10 hours, up to exactly 24, and rejects 15 minutes more (BR-03)', async () => {
    await add({ minutes: 600 });
    await add({ taskId: tasks[1].id, minutes: 600 });
    const third = await add({ taskId: tasks[2].id, minutes: 225 });
    expect(third.status).toBe(201);
    await expectTotal(1425);

    expect((await add({ taskId: tasks[3].id, minutes: 30 })).body.error.code).toBe(
      'DAILY_CAP_EXCEEDED',
    );
    expect((await add({ taskId: tasks[3].id, minutes: 15 })).status).toBe(201);
    await expectTotal(1440);

    const edit = await api(user, 'patch', `/entries/${third.body.data._id}`).send({
      minutes: 240,
    });
    expect(edit.body.error.code).toBe('DAILY_CAP_EXCEEDED');
    await expectTotal(1440);
  });

  it.each(['submitted', 'approved'])('locks a %s day (BR-10)', async (status) => {
    const { body } = await add();
    await DayTimesheet.updateOne({ employeeId: user._id, workDate }, { status });

    const responses = [
      await add({ taskId: tasks[1].id }),
      await api(user, 'patch', `/entries/${body.data._id}`).send({ minutes: 30 }),
      await api(user, 'patch', `/entries/${body.data._id}`).send({ minutes: 90 }),
      await api(user, 'patch', `/entries/${body.data._id}`).send({ note: 'late' }),
      await api(user, 'delete', `/entries/${body.data._id}`),
    ];

    for (const res of responses) expect(res.body.error.code).toBe('DAY_LOCKED');
    await expectTotal(60);
  });

  it('hides another employee’s entry', async () => {
    const { body } = await add();
    const other = await createUser({ role: 'admin' });

    const edit = await api(other, 'patch', `/entries/${body.data._id}`).send({ minutes: 15 });
    const remove = await api(other, 'delete', `/entries/${body.data._id}`);

    expect(edit.status).toBe(404);
    expect(remove.status).toBe(404);
    await expectTotal(60);
  });
});

describe('concurrency', () => {
  it('never exceeds 24 hours with 30 parallel requests of 1 hour', async () => {
    const many = await createTasks((await createProject([user])).project, 30);
    const projectId = String(many[0].projectId);

    const responses = await Promise.all(
      many.map((task) => add({ projectId, taskId: task.id })),
    );

    const statuses = responses.map((res) => res.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(24);
    expect(statuses.filter((status) => status === 409)).toHaveLength(6);
    await expectTotal(1440);
  });

  it('stays consistent when one entry is edited many times at once', async () => {
    const { body } = await add();

    await Promise.all(
      [15, 600, 120, 480, 30, 300].map((minutes) =>
        api(user, 'patch', `/entries/${body.data._id}`).send({ minutes }),
      ),
    );

    const total = await entrySum(user, workDate);
    expect((await dayOf(user, workDate)).totalMinutes).toBe(total);
  });

  it('returns the minutes once when one entry is deleted twice at once', async () => {
    const { body } = await add();
    await add({ taskId: tasks[1].id });

    const responses = await Promise.all(
      [1, 2].map(() => api(user, 'delete', `/entries/${body.data._id}`)),
    );

    expect(responses.map((res) => res.status).sort()).toEqual([200, 404]);
    await expectTotal(60);
  });
});
