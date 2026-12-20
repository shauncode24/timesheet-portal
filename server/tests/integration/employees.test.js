import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { User } from '../../src/models/User.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';

let admin;
let manager;
let employee;

beforeAll(async () => {
  await startTestDb();
  await User.init();
  admin = await createUser({ role: 'admin' });
  manager = await createUser({ role: 'manager' });
  employee = await createUser({ managerId: manager._id });
}, 600000);
afterAll(stopTestDb);

const api = (user, method, path) => request(app)[method](`/api/employees${path}`).set(bearer(user));

const newEmployee = {
  employeeCode: 'emp-100',
  name: 'New Person',
  email: 'New.Person@Example.com',
  password: 'Welcome123',
  department: 'QA',
};

describe('create', () => {
  it('creates an employee who must change password, and audits it without the hash', async () => {
    const res = await api(admin, 'post', '').send({ ...newEmployee, managerId: manager.id });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      employeeCode: 'EMP-100',
      email: 'new.person@example.com',
      role: 'employee',
      mustChangePassword: true,
    });
    expect(res.body.data).not.toHaveProperty('passwordHash');
    const audit = await AuditLog.findOne({ action: 'employee.created' }).lean();
    expect(JSON.stringify(audit)).not.toContain('passwordHash');
  });

  it.each([
    ['email', { employeeCode: 'EMP-101', email: 'NEW.PERSON@example.com' }],
    ['employeeCode', { employeeCode: 'EMP-100', email: 'other@example.com' }],
  ])('rejects a duplicate %s', async (field, overrides) => {
    const res = await api(admin, 'post', '').send({ ...newEmployee, ...overrides });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_KEY');
    expect(res.body.error.details[0].field).toBe(field);
  });

  it('rejects a manager who is only an employee', async () => {
    const res = await api(admin, 'post', '').send({
      ...newEmployee,
      employeeCode: 'EMP-102',
      email: 'x@example.com',
      managerId: employee.id,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('managerId');
  });
});

describe('list', () => {
  it('searches literally, filters and paginates', async () => {
    const found = await api(manager, 'get', '?search=new.person&department=QA&isActive=true');
    expect(found.body.meta).toEqual({ page: 1, limit: 20, total: 1 });

    const literal = await api(manager, 'get', '?search=.*');
    expect(literal.body.meta.total).toBe(0);

    const paged = await api(admin, 'get', '?limit=2&page=2');
    expect(paged.body.data).toHaveLength(2);
    expect(paged.body.meta.total).toBe(4);
  });
});

describe('access', () => {
  it('lets an employee read only their own record', async () => {
    expect((await api(employee, 'get', `/${employee.id}`)).status).toBe(200);
    expect((await api(employee, 'get', `/${admin.id}`)).status).toBe(403);
    expect((await api(employee, 'get', '')).status).toBe(403);
  });

  it.each([
    ['post', ''],
    ['patch', '/:id'],
    ['patch', '/:id/status'],
    ['post', '/:id/reset-password'],
  ])('is admin only: %s %s', async (method, path) => {
    for (const user of [manager, employee]) {
      const res = await api(user, method, path.replace(':id', employee.id)).send({});
      expect(res.status).toBe(403);
    }
  });
});

describe('edit, status and password reset', () => {
  it('updates details and clears an optional field', async () => {
    const res = await api(admin, 'patch', `/${employee.id}`).send({
      name: 'Renamed',
      managerId: null,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Renamed');
    expect(res.body.data).not.toHaveProperty('managerId');
  });

  it('does not let an employee be their own manager', async () => {
    const res = await api(admin, 'patch', `/${manager.id}`).send({ managerId: manager.id });

    expect(res.status).toBe(400);
  });

  it('protects the last admin and your own account (BR-21)', async () => {
    const demote = await api(admin, 'patch', `/${admin.id}`).send({ role: 'manager' });
    const self = await api(admin, 'patch', `/${admin.id}/status`).send({ isActive: false });

    expect(demote.status).toBe(403);
    expect(self.status).toBe(403);

    const second = await createUser({ role: 'admin' });
    const other = await api(admin, 'patch', `/${second.id}/status`).send({ isActive: false });
    expect(other.body.data.isActive).toBe(false);
    // The inactive admin does not count as "another admin".
    expect((await api(admin, 'patch', `/${admin.id}`).send({ role: 'employee' })).status).toBe(403);
  });

  it('issues a temporary password that works and forces a change', async () => {
    const res = await api(admin, 'post', `/${employee.id}/reset-password`);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: employee.email, password: res.body.data.temporaryPassword });

    expect(login.status).toBe(200);
    expect(login.body.data.user.mustChangePassword).toBe(true);
    expect(await AuditLog.countDocuments({ action: 'employee.password_reset' })).toBe(1);
  });
});
