import request from 'supertest';
import { app } from '../../src/app.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { User } from '../../src/models/User.js';
import { seedDemoData } from '../../src/scripts/demoData.js';
import { getDashboard } from '../../src/services/dashboard.service.js';
import { addDays, getDateRange, getDayType, weekStart } from '../../src/utils/dateUtils.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer } from '../helpers/factory.js';
import { today } from '../helpers/timesheet.js';

// A Wednesday, so the week has days before and after it.
const TODAY = '2026-06-17';
let employee;
let manager;
let admin;

beforeAll(async () => {
  await startTestDb();
  await seedDemoData(TODAY);
  [admin, manager, employee] = await Promise.all(
    ['admin@example.com', 'priya@example.com', 'aarav@example.com'].map((email) =>
      User.findOne({ email }),
    ),
  );
}, 600000);
afterAll(stopTestDb);

// The same counts worked out directly from the stored data.
async function expectedOwn(user) {
  const days = await DayTimesheet.find({ employeeId: user._id }).lean();
  const logged = new Set(
    (await TimesheetEntry.find({ employeeId: user._id }).lean()).map((entry) => entry.workDate),
  );
  const holidays = new Set((await Holiday.find().lean()).map((holiday) => holiday.date));
  const monday = weekStart(TODAY);
  return {
    weekMinutes: days
      .filter((day) => day.workDate >= monday && day.workDate <= addDays(monday, 6))
      .reduce((total, day) => total + day.totalMinutes, 0),
    missing: getDateRange(addDays(TODAY, -13), TODAY).filter(
      (date) => getDayType(date, holidays) === 'working' && !logged.has(date),
    ).length,
    rejected: days.filter((day) => day.status === 'rejected').length,
  };
}

describe('dashboard', () => {
  it('gives an employee only their own counts, matching the seed data', async () => {
    const data = await getDashboard(employee, TODAY, true);
    const expected = await expectedOwn(employee);

    expect(data.today).toMatchObject({ date: TODAY, status: 'draft', minutes: 0 });
    expect(data.week).toMatchObject({ from: '2026-06-15', minutes: expected.weekMinutes });
    expect(data.missingDays).toBe(expected.missing);
    expect(data.rejectedDays).toBe(expected.rejected);
    expect(data).not.toHaveProperty('awaitingApproval');
    expect(data).not.toHaveProperty('activeEmployees');
  });

  it('adds the direct reports awaiting approval for a manager', async () => {
    const reports = await User.find({ managerId: manager._id }).distinct('_id');
    const waiting = await DayTimesheet.countDocuments({
      status: 'submitted',
      employeeId: { $in: reports },
    });

    const data = await getDashboard(manager, TODAY);

    expect(waiting).toBeGreaterThan(0);
    expect(data.awaitingApproval).toBe(waiting);
    expect(data).not.toHaveProperty('activeProjects');
  });

  it('adds everyone’s waiting days and the active totals for an admin', async () => {
    const data = await getDashboard(admin, TODAY);

    expect(data.awaitingApproval).toBe(
      await DayTimesheet.countDocuments({ status: 'submitted', employeeId: { $ne: admin._id } }),
    );
    expect(data.activeEmployees).toBe(13);
    expect(data.activeProjects).toBe(4);
  });

  it('counts today, and ignores days before the join date', async () => {
    const newcomer = await User.create({
      employeeCode: 'NEW-1',
      name: 'Newcomer',
      email: 'newcomer@example.com',
      passwordHash: 'x',
      joinDate: TODAY,
    });

    expect((await getDashboard(newcomer, TODAY, true)).missingDays).toBe(1);
  });

  it('leaves today out of the missing days until the cut-off has passed', async () => {
    const newcomer = await User.create({
      employeeCode: 'NEW-2',
      name: 'Early Bird',
      email: 'earlybird@example.com',
      passwordHash: 'x',
      joinDate: addDays(TODAY, -1),
    });

    // 2026-06-17 is a Wednesday, so yesterday is a working day with no entry either way.
    expect((await getDashboard(newcomer, TODAY, false)).missingDays).toBe(1);
    expect((await getDashboard(newcomer, TODAY, true)).missingDays).toBe(2);
    const sameDay = await User.create({
      employeeCode: 'NEW-3',
      name: 'Day One',
      email: 'dayone@example.com',
      passwordHash: 'x',
      joinDate: TODAY,
    });
    expect((await getDashboard(sameDay, TODAY, false)).missingDays).toBe(0);
  });

  it('is served to a logged-in user only', async () => {
    const res = await request(app).get('/api/dashboard').set(bearer(manager));

    expect(res.body.data.today.date).toBe(today());
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
  });
});
