import { hoursToMinutes, isValidEntryMinutes, minutesToHours } from '../../src/utils/minutes.js';

describe('isValidEntryMinutes (BR-02)', () => {
  it.each([15, 30, 480, 600])('accepts %p', (value) => {
    expect(isValidEntryMinutes(value)).toBe(true);
  });

  it.each([0, -15, 10, 20, 615, 15.5, '60', null, undefined, NaN])('rejects %p', (value) => {
    expect(isValidEntryMinutes(value)).toBe(false);
  });
});

describe('conversions', () => {
  it('converts hours to whole minutes', () => {
    expect(hoursToMinutes(0.25)).toBe(15);
    expect(hoursToMinutes(8.5)).toBe(510);
  });

  it('converts minutes to hours with two decimals', () => {
    expect(minutesToHours(510)).toBe(8.5);
    expect(minutesToHours(100)).toBe(1.67);
  });
});
