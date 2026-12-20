import { getCellFlag } from '../../src/utils/cellFlags.js';

const base = { date: '2026-03-02', today: '2026-03-10', dayType: 'working', minutes: 480 };

describe('getCellFlag', () => {
  it.each([
    ['ok', { status: 'approved' }],
    ['ok', { status: 'draft', minutes: 600 }],
    ['under', { status: 'approved', minutes: 465 }],
    ['missing', { minutes: 0 }],
    ['missing', { minutes: 0, date: '2026-03-10' }],
    ['pending', { status: 'submitted' }],
    ['rejected', { status: 'rejected' }],
    ['holiday', { minutes: 0, dayType: 'holiday' }],
    ['holiday', { dayType: 'holiday', status: 'approved', minutes: 60 }],
    ['weekend', { minutes: 0, dayType: 'weekend' }],
    ['future', { minutes: 0, date: '2026-03-11' }],
    [null, { minutes: 0, expected: false }],
  ])('gives %s for %j', (flag, changes) => {
    expect(getCellFlag({ ...base, ...changes })).toBe(flag);
  });
});
