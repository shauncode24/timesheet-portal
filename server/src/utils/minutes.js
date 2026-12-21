export const MINUTE_STEP = 15;
export const MIN_ENTRY_MINUTES = 15;
export const MAX_ENTRY_MINUTES = 600;
// 8 to 10 hours is the usual day: reports flag a working day under 8 h, and the app warns
// outside the range. It is never enforced. The only hard limit is the 24 hours a day holds.
export const MIN_DAY_MINUTES = 480;
export const MAX_DAY_MINUTES = 24 * 60;

export function isValidEntryMinutes(value) {
  return (
    Number.isInteger(value) &&
    value >= MIN_ENTRY_MINUTES &&
    value <= MAX_ENTRY_MINUTES &&
    value % MINUTE_STEP === 0
  );
}

export function hoursToMinutes(hours) {
  return Math.round(hours * 60);
}

export function minutesToHours(minutes) {
  return Math.round((minutes / 60) * 100) / 100;
}
