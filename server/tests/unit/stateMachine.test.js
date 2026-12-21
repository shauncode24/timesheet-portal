import { DAY_ACTIONS, DAY_STATUS, canApply } from '../../src/utils/stateMachine.js';

const statuses = Object.values(DAY_STATUS);

// BR-11, written out independently of the implementation.
const ALLOWED = [
  ['submit', 'draft', 'submitted'],
  ['submit', 'rejected', 'submitted'],
  ['recall', 'submitted', 'draft'],
  ['approve', 'submitted', 'approved'],
  ['reject', 'submitted', 'rejected'],
  ['reopen', 'approved', 'draft'],
];

const forbidden = Object.keys(DAY_ACTIONS).flatMap((action) =>
  statuses
    .filter((status) => !ALLOWED.some(([a, from]) => a === action && from === status))
    .map((status) => [action, status]),
);

describe('day state machine (BR-11)', () => {
  it.each(ALLOWED)('allows %s from %s to %s', (action, from, to) => {
    expect(canApply(action, from)).toBe(true);
    expect(DAY_ACTIONS[action].to).toBe(to);
  });

  it.each(forbidden)('forbids %s from %s', (action, status) => {
    expect(canApply(action, status)).toBe(false);
  });

  it('rejects an unknown action', () => {
    expect(canApply('delete', 'draft')).toBe(false);
  });
});
