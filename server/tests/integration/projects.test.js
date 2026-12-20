import request from 'supertest';
import { app } from '../../src/app.js';
import { AuditLog } from '../../src/models/AuditLog.js';
import { Project } from '../../src/models/Project.js';
import { Task } from '../../src/models/Task.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';

let admin;
let manager;
let member;
let outsider;
let projectId;
let taskId;

beforeAll(async () => {
  await startTestDb();
  await Promise.all([Project.init(), Task.init()]);
  admin = await createUser({ role: 'admin' });
  manager = await createUser({ role: 'manager' });
  member = await createUser();
  outsider = await createUser();
}, 600000);
afterAll(stopTestDb);

const api = (user, method, path) => request(app)[method](`/api${path}`).set(bearer(user));
const details = { code: 'web', name: 'Website', startDate: '2026-01-01' };

describe('projects', () => {
  it('lets an admin create a project with members and tasks', async () => {
    const created = await api(admin, 'post', '/projects').send(details);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ code: 'WEB', status: 'active' });
    projectId = created.body.data._id;

    const members = await api(admin, 'put', `/projects/${projectId}/members`).send({
      employeeIds: [member.id, member.id],
    });
    expect(members.body.data.memberIds).toEqual([member.id]);

    const task = await api(admin, 'post', `/projects/${projectId}/tasks`).send({ name: 'Design' });
    expect(task.status).toBe(201);
    taskId = task.body.data._id;

    for (const action of ['project.created', 'project.members_changed', 'task.created']) {
      expect(await AuditLog.countDocuments({ action })).toBe(1);
    }
  });

  it('rejects a duplicate code, a bad date order and unknown members', async () => {
    const duplicate = await api(admin, 'post', '/projects').send({ ...details, code: 'WEB' });
    expect(duplicate.body.error.code).toBe('DUPLICATE_KEY');

    const dates = await api(admin, 'patch', `/projects/${projectId}`).send({
      endDate: '2025-12-31',
    });
    expect(dates.status).toBe(400);
    expect(dates.body.error.details[0].field).toBe('endDate');

    const unknown = await api(admin, 'put', `/projects/${projectId}/members`).send({
      employeeIds: ['0123456789abcdef01234567'],
    });
    expect(unknown.status).toBe(400);
  });

  it('shows an employee only the projects they are a member of', async () => {
    const mine = await api(member, 'get', '/projects');
    expect(mine.body.data.map((project) => project.code)).toEqual(['WEB']);
    expect(mine.body.data[0]).not.toHaveProperty('memberIds');

    expect((await api(outsider, 'get', '/projects')).body.data).toEqual([]);
    for (const path of [`/projects/${projectId}`, `/projects/${projectId}/tasks`]) {
      const res = await api(outsider, 'get', path);
      expect(res.body.error.code).toBe('PROJECT_NOT_ASSIGNED');
    }
  });

  it('shows managers every project, or only their own with mine=true', async () => {
    expect((await api(manager, 'get', '/projects')).body.data).toHaveLength(1);
    expect((await api(manager, 'get', '/projects?mine=true')).body.data).toHaveLength(0);
  });
});

describe('tasks', () => {
  it('rejects a duplicate name ignoring case, on create and rename', async () => {
    const create = await api(admin, 'post', `/projects/${projectId}/tasks`).send({
      name: 'DESIGN',
    });
    expect(create.status).toBe(409);
    expect(create.body.error.details[0].field).toBe('name');

    const other = await api(admin, 'post', `/projects/${projectId}/tasks`).send({ name: 'Build' });
    const rename = await api(admin, 'patch', `/tasks/${other.body.data._id}`).send({
      name: 'design',
    });
    expect(rename.status).toBe(409);
  });

  it('hides deactivated tasks when filtering on active', async () => {
    await api(admin, 'patch', `/tasks/${taskId}`).send({ isActive: false });

    const active = await api(member, 'get', `/projects/${projectId}/tasks?isActive=true`);
    const all = await api(member, 'get', `/projects/${projectId}/tasks`);

    expect(active.body.data.map((task) => task.name)).toEqual(['Build']);
    expect(all.body.data).toHaveLength(2);
  });
});

describe('access', () => {
  it.each([
    ['post', '/projects'],
    ['patch', '/projects/:id'],
    ['put', '/projects/:id/members'],
    ['post', '/projects/:id/tasks'],
    ['patch', '/tasks/:id'],
  ])('is admin only: %s %s', async (method, path) => {
    for (const user of [manager, member]) {
      const res = await api(user, method, path.replace(':id', projectId)).send({});
      expect(res.status).toBe(403);
    }
  });
});
