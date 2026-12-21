import mongoose from 'mongoose';
import { AuditLog } from '../../src/models/AuditLog.js';
import { DayTimesheet } from '../../src/models/DayTimesheet.js';
import { Holiday } from '../../src/models/Holiday.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { TimesheetEntry } from '../../src/models/TimesheetEntry.js';
import { User } from '../../src/models/User.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';

const models = [User, Project, Task, Holiday, TimesheetEntry, DayTimesheet, AuditLog];
const newId = () => new mongoose.Types.ObjectId();

beforeAll(async () => {
  await startTestDb();
  await Promise.all(models.map((model) => model.init()));
}, 600000);

afterAll(stopTestDb);

const uniqueIndexes = async (model) =>
  (await model.collection.indexes())
    .filter((index) => index.unique)
    .map((index) => Object.keys(index.key).join(','))
    .sort();

describe('indexes', () => {
  it.each([
    [User, ['email', 'employeeCode']],
    [Project, ['code']],
    [Task, ['projectId,nameKey']],
    [Holiday, ['date']],
    [TimesheetEntry, ['employeeId,workDate,projectId,taskId']],
    [DayTimesheet, ['employeeId,workDate']],
  ])('creates the unique indexes of %p', async (model, expected) => {
    expect(await uniqueIndexes(model)).toEqual(expected);
  });
});

describe('uniqueness and validation', () => {
  const user = { employeeCode: 'emp-001', name: 'Test User', passwordHash: 'hash' };

  it('treats email case-insensitively and hides the password hash (BR-18)', async () => {
    const created = await User.create({ ...user, email: 'A@Example.com' });

    expect(created.toJSON()).not.toHaveProperty('passwordHash');
    await expect(
      User.create({ ...user, employeeCode: 'EMP-002', email: 'a@example.com' }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('treats task names case-insensitively within a project', async () => {
    const projectId = newId();
    await Task.create({ projectId, name: 'Testing' });

    await expect(Task.create({ projectId, name: ' TESTING ' })).rejects.toMatchObject({
      code: 11000,
    });
    await expect(Task.create({ projectId: newId(), name: 'Testing' })).resolves.toBeDefined();
  });

  it('rejects an end date before the start date', async () => {
    const project = new Project({
      code: 'P1',
      name: 'Project',
      startDate: '2026-12-10',
      endDate: '2026-12-09',
    });

    await expect(project.validate()).rejects.toThrow('Must not be before startDate');
  });

  it('rejects bad minutes and impossible dates', async () => {
    const entry = new TimesheetEntry({
      employeeId: newId(),
      projectId: newId(),
      taskId: newId(),
      workDate: '2026-02-31',
      minutes: 20,
    });

    await expect(entry.validate()).rejects.toMatchObject({
      errors: { workDate: expect.anything(), minutes: expect.anything() },
    });
  });
});

describe('audit log is append-only', () => {
  const message = 'Audit log records cannot be updated or deleted';
  let record;

  beforeAll(async () => {
    record = await AuditLog.create({ action: 'holiday.created', entityType: 'Holiday' });
  });

  it.each([
    ['updateOne', () => AuditLog.updateOne({}, { reason: 'x' })],
    ['updateMany', () => AuditLog.updateMany({}, { reason: 'x' })],
    ['findOneAndUpdate', () => AuditLog.findOneAndUpdate({}, { reason: 'x' })],
    ['replaceOne', () => AuditLog.replaceOne({}, { reason: 'x' })],
    ['findOneAndReplace', () => AuditLog.findOneAndReplace({}, { reason: 'x' })],
    ['deleteOne', () => AuditLog.deleteOne({})],
    ['deleteMany', () => AuditLog.deleteMany({})],
    ['findOneAndDelete', () => AuditLog.findOneAndDelete({})],
    ['bulkWrite', () => AuditLog.bulkWrite([{ deleteMany: { filter: {} } }])],
    ['document updateOne', () => record.updateOne({ reason: 'x' })],
    ['document deleteOne', () => record.deleteOne()],
    [
      'save of an existing record',
      () => {
        record.reason = 'x';
        return record.save();
      },
    ],
  ])('blocks %s', async (name, change) => {
    await expect(change()).rejects.toThrow(message);
    expect(await AuditLog.countDocuments({ reason: { $exists: false } })).toBe(1);
  });
});
