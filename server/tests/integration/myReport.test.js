import request from 'supertest';
import { app } from '../../src/app.js';
import { toCsvRow } from '../../src/utils/csv.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';
import { bearer } from '../helpers/factory.js';
import { createReportFixture, parseCsv } from '../helpers/reportFixture.js';

let alice;

beforeAll(async () => {
  await startTestDb();
  ({ alice } = await createReportFixture());
}, 600000);
afterAll(stopTestDb);

const summary = (query) =>
  request(app)
    .get('/api/reports/me/summary')
    .query({ from: '2026-03-01', to: '2026-03-31', ...query })
    .set(bearer(alice));

describe('my summary (R1)', () => {
  it('includes every status by default and matches the hand-worked totals', async () => {
    const { data } = (await summary()).body;

    expect(data.totals).toEqual({ minutes: 1815, hours: 30.25, daysLogged: 5 });
    expect(data.byProject).toMatchObject([
      {
        code: 'ONE',
        minutes: 1155,
        share: 63.64,
        byTask: [
          { name: 'Development', minutes: 660 },
          { name: 'Task 1', minutes: 495 },
        ],
      },
      { code: 'TWO', minutes: 660, hours: 11, share: 36.36 },
    ]);
    expect(data.byDay.map((day) => [day.date.slice(-2), day.minutes])).toEqual([
      ['02', 480],
      ['03', 495],
      ['05', 240],
      ['06', 480],
      ['07', 120],
    ]);
  });

  it('respects the status filter and the range', async () => {
    const approved = (await summary({ status: 'approved' })).body.data;
    expect(approved.totals.minutes).toBe(600);
    expect(approved.byProject.map((project) => project.minutes)).toEqual([420, 180]);

    const oneDay = (await summary({ from: '2026-03-02', to: '2026-03-02' })).body.data;
    expect(oneDay.totals.minutes).toBe(480);
  });

  it('is empty when there is nothing', async () => {
    const { data } = (await summary({ from: '2025-01-01', to: '2025-01-31' })).body;

    expect(data).toMatchObject({ totals: { minutes: 0 }, byProject: [], byDay: [] });
  });

  it.each([
    ['from after to', { from: '2026-03-02', to: '2026-03-01' }, 400],
    ['367 days', { from: '2026-01-01', to: '2027-01-02' }, 400],
    ['366 days', { from: '2026-01-01', to: '2027-01-01' }, 200],
    ['a bad status', { status: 'approved,nope' }, 400],
  ])('handles %s (BR-20)', async (name, query, status) => {
    expect((await summary(query)).status).toBe(status);
  });

  it('exports CSV that parses back to the same numbers', async () => {
    const res = await summary({ format: 'csv' });

    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('my-summary_2026-03-01_2026-03-31.csv');
    expect(parseCsv(res.text)).toEqual([
      ['Project', 'Task', 'Hours', 'Share %'],
      ['First, "quoted"', 'Development', '11', '36.36'],
      ['First, "quoted"', 'Task 1', '8.25', '27.27'],
      ['Second', 'Development', '11', '36.36'],
    ]);
  });

  it('neutralises spreadsheet formulas', () => {
    expect(toCsvRow(['=1+1', '@x', 5])).toBe("'=1+1,'@x,5");
  });
});
