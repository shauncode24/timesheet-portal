// The usual day is 8 to 10 hours. Outside it the page warns but never blocks; the only hard
// limit is the 24 hours a day holds.
export const MIN_DAY_MINUTES = 480;
export const USUAL_MAX_DAY_MINUTES = 600;
export const MAX_DAY_MINUTES = 24 * 60;

export const toHours = (minutes) => Math.round((minutes / 60) * 100) / 100;

// Returns whole minutes for a valid hours value (0.25 to 10 in 0.25 steps), otherwise null.
export function parseHours(value) {
  const minutes = Number(value) * 60;
  const valid = Number.isInteger(minutes) && minutes >= 15 && minutes <= 600 && minutes % 15 === 0;
  return valid ? minutes : null;
}

export const HOURS_MESSAGE = 'Enter 0.25 to 10 hours, in steps of 0.25';
