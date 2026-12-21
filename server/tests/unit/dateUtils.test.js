import {
  addDays,
  getDateRange,
  getDayType,
  getMonthDates,
  hourIn,
  isFutureDate,
  isTooOld,
  isValidDate,
  isValidMonth,
  todayIn,
  startOfDay,
} from '../../src/utils/dateUtils.js';

describe('isValidDate', () => {
  it('accepts real dates, including a leap day', () => {
    expect(isValidDate('2026-12-20')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true);
  });

  it.each(['2026-02-31', '2026-02-29', '2026-13-01', '2026-1-1', '20-12-2026', '', null])(
    'rejects %p',
    (value) => {
      expect(isValidDate(value)).toBe(false);
    },
  );
});

describe('isValidMonth', () => {
  it('checks the YYYY-MM shape and range', () => {
    expect(isValidMonth('2026-12')).toBe(true);
    expect(isValidMonth('2026-00')).toBe(false);
    expect(isValidMonth('2026-13')).toBe(false);
  });
});

describe('todayIn', () => {
  it('uses the organisation timezone, not UTC', () => {
    // 20:00 UTC on 19 December is already 01:30 on 20 December in Asia/Kolkata.
    const now = new Date('2026-12-19T20:00:00Z');

    expect(todayIn('Asia/Kolkata', now)).toBe('2026-12-20');
  });
});

describe('hourIn', () => {
  it('reads the clock in the organisation timezone, with midnight as 0', () => {
    // 12:30 UTC is 18:00 in Asia/Kolkata; 18:30 UTC is 00:00 the next day.
    expect(hourIn('Asia/Kolkata', new Date('2026-12-19T12:30:00Z'))).toBe(18);
    expect(hourIn('Asia/Kolkata', new Date('2026-12-19T18:30:00Z'))).toBe(0);
  });
});

describe('ranges', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(getDateRange('2026-02-27', '2026-03-01')).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
    ]);
  });

  it('lists every day of a month', () => {
    expect(getMonthDates('2026-02')).toHaveLength(28);
    expect(getMonthDates('2028-02')).toHaveLength(29);
    expect(getMonthDates('2026-12').at(-1)).toBe('2026-12-31');
  });
});

describe('getDayType', () => {
  const holidays = new Set(['2026-12-25', '2026-12-26']);

  it('classifies working days, weekends and holidays (BR-05)', () => {
    expect(getDayType('2026-12-18', holidays)).toBe('working');
    expect(getDayType('2026-12-19', holidays)).toBe('weekend');
    expect(getDayType('2026-12-20', holidays)).toBe('weekend');
    expect(getDayType('2026-12-25', holidays)).toBe('holiday');
  });

  it('prefers holiday over weekend', () => {
    expect(getDayType('2026-12-26', holidays)).toBe('holiday');
  });
});

describe('entry date limits (BR-06, BR-07)', () => {
  const today = '2026-12-20';

  it('flags only dates after today as future', () => {
    expect(isFutureDate(today, today)).toBe(false);
    expect(isFutureDate('2026-12-21', today)).toBe(true);
  });

  it('allows exactly the backdate limit and no older', () => {
    expect(isTooOld('2026-12-06', today, 14)).toBe(false);
    expect(isTooOld('2026-12-05', today, 14)).toBe(true);
  });
});

describe('startOfDay', () => {
  it.each([
    ['Asia/Kolkata', '2026-03-01T18:30:00.000Z'],
    ['UTC', '2026-03-02T00:00:00.000Z'],
    ['America/New_York', '2026-03-02T05:00:00.000Z'],
  ])('finds midnight in %s', (timeZone, expected) => {
    expect(startOfDay('2026-03-02', timeZone).toISOString()).toBe(expected);
  });
});
