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
  it.each([
    'monthly?month=2026-03',
    'employees?from=2026-03-01&to=2026-03-31',
    'projects?from=2026-03-01&to=2026-03-31',
    'compliance?from=2026-03-01&to=2026-03-31',
  ])('closes %s to employees', async (path) => {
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

const march = { from: '2026-03-01', to: '2026-03-31' };

describe('employee totals (R3)', () => {
  it('matches the hand-worked totals, days and averages', async () => {
    const { data } = (await get('employees', march)).body;

    expect(data.rows).toMatchObject([
      {
        name: 'Alice',
        minutes: 1095,
        daysLogged: 3,
        averageMinutes: 365,
        byProject: [
          { code: 'ONE', minutes: 915 },
          { code: 'TWO', minutes: 180 },
        ],
      },
      { name: 'Bob', minutes: 960, daysLogged: 3, averageMinutes: 320 },
    ]);
    expect(data.totals.minutes).toBe(2055);
  });

  it('respects the status filter and exports the same numbers', async () => {
    const all = await get('employees', { ...march, status: 'draft,submitted,approved,rejected' });
    expect(all.body.data.rows[0].minutes).toBe(1815);

    const csv = await get('employees', { ...march, format: 'csv' });
    expect(parseCsv(csv.text).slice(1).map((line) => line.slice(1))).toEqual([
      ['Alice', '18.25', '3', '6.08'],
      ['Bob', '16', '3', '5.33'],
    ]);
  });
});

describe('project totals (R4)', () => {
  it('matches the hand-worked totals by employee and task', async () => {
    const { data } = (await get('projects', march)).body;

    expect(data.rows).toMatchObject([
      {
        code: 'ONE',
        minutes: 1515,
        contributors: 2,
        byEmployee: [
          { name: 'Alice', minutes: 915 },
          { name: 'Bob', minutes: 600 },
        ],
        byTask: [
          { name: 'Development', minutes: 1020 },
          { name: 'Task 1', minutes: 495 },
        ],
      },
      { code: 'TWO', minutes: 540, contributors: 2 },
    ]);
  });

  it('respects the status filter and exports the same numbers', async () => {
    const draft = await get('projects', { ...march, status: 'draft' });
    expect(draft.body.data.rows).toMatchObject([{ code: 'ONE', minutes: 240, contributors: 1 }]);

    const csv = await get('projects', { ...march, format: 'csv' });
    expect(parseCsv(csv.text).slice(1)).toEqual([
      ['ONE', 'First, "quoted"', '25.25', '2'],
      ['TWO', 'Second', '9', '2'],
    ]);
  });
});

describe('compliance (R5)', () => {
  const week = { from: '2026-03-02', to: '2026-03-08' };

  it('lists missing and under-8 working days, skipping holidays and weekends', async () => {
    const { data } = (await get('compliance', week)).body;
    const rows = Object.fromEntries(data.rows.map((row) => [row.name, row]));

    expect(rows.Alice.missing).toEqual([]);
    expect(rows.Alice.under).toEqual([{ date: '2026-03-05', minutes: 240, hours: 4 }]);
    expect(rows.Bob.missing).toEqual(['2026-03-05', '2026-03-06']);
    expect(rows.Bob.under).toEqual([{ date: '2026-03-03', minutes: 300, hours: 5 }]);
    expect(rows.Mona.missing).toEqual(['2026-03-02', '2026-03-03', '2026-03-05', '2026-03-06']);
  });

  it('ignores the future and rejects a bad range', async () => {
    const future = await get('compliance', { from: '2099-01-01', to: '2099-01-31' });
    expect(future.body.data.rows).toEqual([]);

    expect((await get('compliance', { from: '2026-03-08', to: '2026-03-02' })).status).toBe(400);
  });
});
