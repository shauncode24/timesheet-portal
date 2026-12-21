import request from 'supertest';
import { app } from '../../src/app.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { findPreviousWorkingDay } from '../../src/services/copyDay.service.js';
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
  await Promise.all([DayTimesheet, TimesheetEntry].map((model) => model.init()));
}, 600000);
afterAll(stopTestDb);

const target = recentDate();
const source = recentDate({ skip: 1 });
let user;
let project;
let tasks;

beforeEach(async () => {
  await Holiday.deleteMany({});
  user = await createUser();
  ({ project } = await createProject([user]));
  tasks = await createTasks(project, 4);
});

const call = (path, body) => request(app).post(`/api/timesheets${path}`).set(bearer(user)).send(body);
const add = (workDate, task, minutes, note) =>
  call('/entries', { workDate, projectId: project.id, taskId: task.id, minutes, note });
const copy = (date = target) => call(`/days/${date}/copy-previous`);

describe('previous working day', () => {
  // 2026-03-09 is a Monday.
  it('skips weekends and holidays', async () => {
    expect(await findPreviousWorkingDay('2026-03-09')).toBe('2026-03-06');

    await Holiday.create({ date: '2026-03-06', name: 'Friday off' });
    expect(await findPreviousWorkingDay('2026-03-09')).toBe('2026-03-05');
  });
});

describe('copy previous working day (FR-S8)', () => {
  it('copies entries with their notes and updates the day total', async () => {
    await add(source, tasks[0], 300, 'Review');
    await add(source, tasks[1], 180);

    const res = await copy();

    expect(res.body.data).toEqual({ from: source, copied: 2, skipped: [] });
    expect((await dayOf(user, target)).totalMinutes).toBe(480);
    expect(await entrySum(user, target)).toBe(480);
    expect(await TimesheetEntry.exists({ workDate: target, note: 'Review' })).toBeTruthy();
  });

  it('skips entries that would break a rule and keeps the rest', async () => {
    await add(source, tasks[0], 60);
    await add(source, tasks[1], 60);
    await add(source, tasks[2], 480);
    await add(target, tasks[0], 120);
    await Task.updateOne({ _id: tasks[1]._id }, { isActive: false });

    const res = await copy();

    expect(res.body.data.copied).toBe(1);
    expect(res.body.data.skipped.map((item) => [item.task, item.code])).toEqual([
      ['Task 1', 'DUPLICATE_ENTRY'],
      ['Task 2', 'VALIDATION_ERROR'],
    ]);
    expect((await dayOf(user, target)).totalMinutes).toBe(600);

    const again = await copy();
    expect(again.body.data).toMatchObject({ copied: 0 });
    expect(await entrySum(user, target)).toBe(600);
  });

  it('never goes over 24 hours', async () => {
    await add(source, tasks[0], 600);
    await add(source, tasks[1], 600);
    await add(target, tasks[2], 300);

    const res = await copy();

    expect(res.body.data.copied).toBe(1);
    expect(res.body.data.skipped[0].code).toBe('DAILY_CAP_EXCEEDED');
    expect(await entrySum(user, target)).toBe(900);
  });

  it('refuses a locked day, a bad date and an empty source', async () => {
    expect((await copy()).body.error.code).toBe('NOT_FOUND');
    expect((await copy(addDays(today(), 1))).body.error.code).toBe('DATE_IN_FUTURE');

    await add(source, tasks[0], 60);
    await DayTimesheet.create({ employeeId: user._id, workDate: target, status: 'submitted' });
    expect((await copy()).body.error.code).toBe('DAY_LOCKED');
  });
});
