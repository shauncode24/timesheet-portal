import { MIN_DAY_MINUTES } from './minutes.js';
import { DAY_STATUS } from './stateMachine.js';

/*
 * The flag of one employee-day in the monthly grid (spec section 8). `minutes` is everything
 * logged that day, whatever the report's filters show. `expected` is false before the join
 * date and for inactive employees, who cannot be "missing".
 */
export function getCellFlag({ date, today, dayType, minutes, status, expected = true }) {
  if (date > today) return 'future';
  if (minutes > 0) {
    if (status === DAY_STATUS.REJECTED) return 'rejected';
    if (status === DAY_STATUS.SUBMITTED) return 'pending';
    if (dayType !== 'working') return dayType;
    return minutes < MIN_DAY_MINUTES ? 'under' : 'ok';
  }
  if (dayType !== 'working') return dayType;
  return expected ? 'missing' : null;
}
