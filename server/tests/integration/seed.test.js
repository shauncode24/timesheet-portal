import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { User } from '../../src/models/User.js';
import { seedDemoData } from '../../src/scripts/demoData.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';

beforeAll(startTestDb, 600000);
afterAll(stopTestDb);

const TODAY = '2026-06-15';
const models = [User, Project, Task, Holiday, TimesheetEntry, DayTimesheet];

const snapshot = () =>
  Promise.all(
    models.map(async (model) =>
      JSON.stringify(await model.find().select('+passwordHash').sort({ _id: 1 }).lean()),
    ),
  );

describe('demo seed', () => {
  it('creates the data of spec section 15, and changes nothing when run again', async () => {
    await seedDemoData(TODAY);
    const first = await snapshot();
    const again = await seedDemoData(TODAY);

    expect(await snapshot()).toEqual(first);
    expect(again.newDays).toBe(0);

    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
    expect(await User.countDocuments({ role: 'manager' })).toBe(2);
    expect(await User.countDocuments({ role: 'employee', managerId: { $ne: null } })).toBe(10);
    expect(await Project.countDocuments()).toBe(4);
    for (const project of await Project.find()) {
      const tasks = await Task.countDocuments({ projectId: project._id });
      expect(tasks).toBeGreaterThanOrEqual(3);
      expect(tasks).toBeLessThanOrEqual(5);
    }
  });

  it('gives every report state some data, with totals that match the entries', async () => {
    for (const status of ['draft', 'submitted', 'approved', 'rejected']) {
      expect(await DayTimesheet.countDocuments({ status })).toBeGreaterThan(0);
    }
    expect(await DayTimesheet.countDocuments({ totalMinutes: { $lt: 480 } })).toBeGreaterThan(0);

    const sums = await TimesheetEntry.aggregate([
      { $group: { _id: { e: '$employeeId', d: '$workDate' }, minutes: { $sum: '$minutes' } } },
    ]);
    const days = await DayTimesheet.find().lean();
    const totals = new Map(days.map((day) => [`${day.employeeId}:${day.workDate}`, day]));
    expect(sums).toHaveLength(days.length);
    for (const { _id, minutes } of sums) {
      expect(totals.get(`${_id.e}:${_id.d}`).totalMinutes).toBe(minutes);
    }
    for (const entry of await TimesheetEntry.find()) await entry.validate();
  });
});
