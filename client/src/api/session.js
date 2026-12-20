// The token lives in memory, with sessionStorage so a page refresh keeps the session.
const STORAGE_KEY = 'timesheet.token';

let token = sessionStorage.getItem(STORAGE_KEY);
const listeners = new Set();

export const getToken = () => token;

export function setToken(value) {
  token = value;
  if (value) sessionStorage.setItem(STORAGE_KEY, value);
  else sessionStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}

export function subscribeToToken(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
