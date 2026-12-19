import { isDbConnected } from '../config/db.js';

export function getHealth() {
  const connected = isDbConnected();
  return {
    status: connected ? 'ok' : 'degraded',
    database: connected ? 'connected' : 'disconnected',
  };
}
