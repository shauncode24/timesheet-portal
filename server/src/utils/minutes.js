export const MINUTE_STEP = 15;
export const MIN_ENTRY_MINUTES = 15;
export const MAX_ENTRY_MINUTES = 600;
export const MIN_DAY_MINUTES = 480;
export const MAX_DAY_MINUTES = 600;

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
