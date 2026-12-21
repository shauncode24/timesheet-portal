/*
 * Spec section 3, rule by rule, where no other test file already names the rule.
 * Other rules: BR-02/03/06/07/08/09/10/17 timesheets.test.js, BR-04 submit.test.js,
 * BR-11 stateMachine.test.js and approvals.test.js, BR-13 approvals.test.js,
 * BR-19 auth.test.js, BR-20 myReport.test.js, BR-21 employees.test.js.
 */
import request from 'supertest';
import { app } from '../../src/app.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { User } from '../../src/models/User.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { PASSWORD, bearer, createUser } from '../helpers/factory.js';
import { createProject, recentDate } from '../helpers/timesheet.js';

beforeAll(async () => {
  await startTestDb();
  await Promise.all([DayTimesheet, TimesheetEntry, Project, Task, User].map((model) => model.init()));
}, 600000);
afterAll(stopTestDb);

const call = (user, method, path) => request(app)[method](`/api${path}`).set(bearer(user));

let admin;
let manager;
let employee;
let project;
let task;

beforeEach(async () => {
  await Promise.all([DayTimesheet.deleteMany({}), TimesheetEntry.deleteMany({})]);
  admin = await createUser({ role: 'admin' });
  manager = await createUser({ role: 'manager' });
  employee = await createUser({ managerId: manager._id });
  ({ project, task } = await createProject([employee]));
});

const log = (user, workDate, minutes = 480, extra = {}) =>
  call(user, 'post', '/timesheets/entries').send({
    workDate,
    projectId: project.id,
    taskId: task.id,
    minutes,
    ...extra,
  });

describe('BR-01 an entry is one employee, date, project, task and minutes, plus a note', () => {
  it('stores exactly those', async () => {
    const workDate = recentDate();
    const res = await log(employee, workDate, 90, { note: 'Fixed the login bug' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      employeeId: employee.id,
      workDate,
      projectId: project.id,
      taskId: task.id,
      minutes: 90,
      note: 'Fixed the login bug',
    });
  });
});

describe('BR-05 a working day is Monday to Friday and not a holiday', () => {
  it('lets weekend and holiday entries in, and never requires them', async () => {
    const weekend = recentDate({ weekend: true });
    expect((await log(employee, weekend, 60)).status).toBe(201);

    const weekday = recentDate({ skip: 1 });
    await Holiday.create({ date: weekday, name: 'Company day' });
    expect((await log(employee, weekday, 60)).status).toBe(201);
  });
});

describe('BR-12 rejection needs a comment of 5 to 500 characters', () => {
  const reject = (comment, workDate) =>
    call(manager, 'post', '/approvals/reject').send({ employeeId: employee.id, workDate, comment });

  it.each([
    [4, 400],
    [5, 200],
    [500, 200],
    [501, 400],
  ])('with %i characters answers %i', async (length, expected) => {
    const workDate = recentDate();
    await log(employee, workDate, 480);
    await call(employee, 'post', `/timesheets/days/${workDate}/submit`);

    expect((await reject('x'.repeat(length), workDate)).status).toBe(expected);
  });
});

describe('BR-14 a deactivated employee cannot log in, but their history stays', () => {
  it('refuses the login and keeps the hours in reports', async () => {
    const workDate = recentDate();
    await log(employee, workDate, 480);
    await call(admin, 'patch', `/employees/${employee.id}/status`).send({ isActive: false });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: employee.email, password: PASSWORD });
    expect(login.status).toBe(401);

    const report = await call(manager, 'get', `/reports/employees?from=${workDate}&to=${workDate}&status=draft`);
    expect(report.status).toBe(200);
    expect(JSON.stringify(report.body.data)).toContain(employee.name);
    expect(await TimesheetEntry.countDocuments({ employeeId: employee._id })).toBe(1);
  });
});

describe('BR-15 nothing is hard-deleted', () => {
  it.each(['/employees', '/projects', '/tasks'])('has no DELETE route under %s', async (base) => {
    const res = await call(admin, 'delete', `${base}/${employee.id}`);

    expect(res.status).toBe(404);
    expect(await User.countDocuments({ _id: employee._id })).toBe(1);
  });
});

describe('BR-16 removing a member keeps their entries', () => {
  it('leaves the logged time as it was', async () => {
    const workDate = recentDate();
    await log(employee, workDate, 120);

    const res = await call(admin, 'put', `/projects/${project.id}/members`).send({ employeeIds: [] });

    expect(res.status).toBe(200);
    expect(await TimesheetEntry.countDocuments({ employeeId: employee._id, workDate })).toBe(1);
    expect((await DayTimesheet.findOne({ employeeId: employee._id, workDate })).totalMinutes).toBe(120);
  });
});

describe('BR-18 email and employee code are unique', () => {
  it('refuses an email that differs only by case, and a repeated code', async () => {
    const body = { employeeCode: 'NEW-9', name: 'Dup', email: employee.email.toUpperCase(), password: 'Welcome123' };

    expect((await call(admin, 'post', '/employees').send(body)).status).toBe(409);
    const code = await call(admin, 'post', '/employees').send({
      ...body,
      email: 'fresh@example.com',
      employeeCode: employee.employeeCode.toLowerCase(),
    });
    expect(code.status).toBe(409);
  });
});

describe('BR-19 password strength applies when an admin sets one too', () => {
  it.each(['short1', 'noDigitsHere', '12345678'])('rejects %p', async (password) => {
    const res = await call(admin, 'post', '/employees').send({
      employeeCode: 'PW-1',
      name: 'Weak',
      email: 'weak@example.com',
      password,
    });

    expect(res.status).toBe(400);
  });
});
