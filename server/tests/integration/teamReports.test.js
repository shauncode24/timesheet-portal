import request from 'supertest';
import { app } from '../../src/app.js';
import { User } from '../../src/models/User.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer, createUser } from '../helpers/factory.js';
import { createReportFixture, parseCsv } from '../helpers/reportFixture.js';

let fixture;

beforeAll(async () => {
  await startTestDb();
  fixture = await createReportFixture();
}, 600000);
afterAll(stopTestDb);

const get = (path, query = {}, as = fixture.manager) =>
  request(app).get(`/api/reports/${path}`).query(query).set(bearer(as));

describe('access', () => {
  it.each(['monthly?month=2026-03'])('closes %s to employees', async (path) => {
    const res = await request(app).get(`/api/reports/${path}`).set(bearer(fixture.alice));

    expect(res.status).toBe(403);
  });
});

describe('monthly grid (R2)', () => {
  const grid = async (query) => (await get('monthly', { month: '2026-03', ...query })).body.data;
  const row = (data, name) => data.rows.find((item) => item.employee.name === name);
  const cell = (data, name, day) => row(data, name).cells[day - 1];
  const column = (data, day) => data.columnTotals[day - 1].minutes;

  it('counts submitted and approved days, with row and column totals', async () => {
    const data = await grid();

    expect(data.days).toHaveLength(31);
    expect(row(data, 'Alice').minutes).toBe(1095);
    expect(row(data, 'Bob').minutes).toBe(960);
    expect(row(data, 'Mona').minutes).toBe(0);
    expect([2, 3, 4, 5, 6, 7].map((day) => column(data, day))).toEqual([
      1080, 795, 60, 0, 0, 120,
    ]);
    expect(data.totals).toEqual({ minutes: 2055, hours: 34.25 });
  });

  it('flags every kind of cell', async () => {
    const data = await grid();
    const flags = [1, 2, 3, 4, 5, 6, 7, 9].map((day) => cell(data, 'Alice', day).flag);

    expect(flags).toEqual([
      'weekend',
      'ok',
      'pending',
      'holiday',
      'under',
      'rejected',
      'weekend',
      'missing',
    ]);
    // Logged but not counted under the default filter.
    expect(cell(data, 'Alice', 5)).toMatchObject({ minutes: 0, loggedMinutes: 240 });
    expect(cell(data, 'Bob', 3).flag).toBe('under');
    expect(cell(data, 'Bob', 4).flag).toBe('holiday');
  });

  it('applies the status, project, department and employee filters', async () => {
    const all = await grid({ status: 'draft,submitted,approved,rejected' });
    expect(all.totals.minutes).toBe(2775);

    const onSecond = await grid({ projectId: fixture.second.id });
    expect(onSecond.totals.minutes).toBe(540);
    expect(onSecond.rows.map((item) => item.employee.name)).toEqual(['Alice', 'Bob']);
    // Flags still judge the whole day.
    expect(cell(onSecond, 'Alice', 2)).toMatchObject({ minutes: 180, flag: 'ok' });

    expect((await grid({ department: 'QA' })).rows).toHaveLength(1);
    expect((await grid({ employeeId: fixture.bob.id })).totals.minutes).toBe(960);
  });

  it('does not expect days before the join date or from inactive employees', async () => {
    const late = await createUser({ name: 'Zed', joinDate: '2026-03-10' });
    const gone = await createUser({ name: 'Gone', isActive: false });

    const data = await grid();
    expect(cell(data, 'Zed', 9).flag).toBeNull();
    expect(cell(data, 'Zed', 10).flag).toBe('missing');
    expect(row(data, 'Gone')).toBeUndefined();

    await User.deleteMany({ _id: { $in: [late._id, gone._id] } });
  });

  it('exports CSV matching the screen', async () => {
    const res = await get('monthly', { month: '2026-03', format: 'csv' });
    const [header, ...rows] = parseCsv(res.text);

    expect(header).toHaveLength(34);
    const alice = rows.find((line) => line[1] === 'Alice');
    expect(alice[3]).toBe('8');
    expect(alice.at(-1)).toBe('18.25');
  });

  it('rejects a bad month', async () => {
    expect((await get('monthly', { month: '2026-13' })).status).toBe(400);
  });
});
