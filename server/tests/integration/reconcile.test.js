import request from 'supertest';
import { app } from '../../src/app.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { findMismatches, reconcile } from '../../src/services/reconcile.service.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';
import { createProject, createTasks, dayOf, recentDate } from '../helpers/timesheet.js';

beforeAll(async () => {
  await startTestDb();
  await Promise.all([DayTimesheet, TimesheetEntry, Project, Task].map((model) => model.init()));
}, 600000);
afterAll(stopTestDb);

const workDate = recentDate();
let user;

// Two entries made through the API, so the totals are the ones the real flow produces.
beforeEach(async () => {
  await Promise.all([DayTimesheet.deleteMany({}), TimesheetEntry.deleteMany({})]);
  user = await createUser();
  const { project } = await createProject([user]);
  const tasks = await createTasks(project, 2);
  for (const [task, minutes] of [[tasks[0], 120], [tasks[1], 240]]) {
    const res = await request(app)
      .post('/api/timesheets/entries')
      .set(bearer(user))
      .send({ workDate, projectId: project.id, taskId: task.id, minutes });
    expect(res.status).toBe(201);
  }
});

describe('reconcile (spec 7.6)', () => {
  it('reports zero mismatches after normal use', async () => {
    const result = await findMismatches();

    expect(result.checked).toBe(1);
    expect(result.mismatches).toEqual([]);
  });

  it('finds a deliberately broken total and leaves it alone without --fix', async () => {
    await DayTimesheet.updateOne({ employeeId: user._id, workDate }, { totalMinutes: 600 });

    const result = await reconcile();

    expect(result.mismatches).toEqual([
      expect.objectContaining({ workDate, stored: 600, expected: 360 }),
    ]);
    expect(result.repaired).toBe(0);
    expect((await dayOf(user, workDate)).totalMinutes).toBe(600);
  });

  it('repairs a broken total, after which a second run is clean', async () => {
    await DayTimesheet.updateOne({ employeeId: user._id, workDate }, { totalMinutes: 15 });

    const fixed = await reconcile({ fix: true });

    expect(fixed.repaired).toBe(1);
    expect((await dayOf(user, workDate)).totalMinutes).toBe(360);
    expect((await findMismatches()).mismatches).toEqual([]);
  });

  it('resets a day whose entries are all gone to zero, keeping its status', async () => {
    await TimesheetEntry.deleteMany({ employeeId: user._id });

    const fixed = await reconcile({ fix: true });

    expect(fixed.mismatches).toHaveLength(1);
    expect(await dayOf(user, workDate)).toMatchObject({ totalMinutes: 0, status: 'draft' });
  });

  it('recreates a missing day record from its entries', async () => {
    await DayTimesheet.deleteOne({ employeeId: user._id, workDate });

    const found = await findMismatches();
    expect(found.mismatches).toEqual([expect.objectContaining({ stored: null, expected: 360 })]);

    await reconcile({ fix: true });
    expect((await dayOf(user, workDate)).totalMinutes).toBe(360);
  });

  it('never changes an entry or the day status', async () => {
    await DayTimesheet.updateOne({ employeeId: user._id, workDate }, { totalMinutes: 0, status: 'submitted' });
    const before = await TimesheetEntry.find({ employeeId: user._id }).lean();

    await reconcile({ fix: true });

    expect(await TimesheetEntry.find({ employeeId: user._id }).lean()).toEqual(before);
    expect((await dayOf(user, workDate)).status).toBe('submitted');
  });
});
