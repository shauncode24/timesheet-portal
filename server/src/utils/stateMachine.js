export const DAY_STATUS = Object.freeze({
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

const { DRAFT, SUBMITTED, APPROVED, REJECTED } = DAY_STATUS;

// BR-11. `from` is also used as the filter of the conditional update that applies the action.
export const DAY_ACTIONS = Object.freeze({
  submit: { from: [DRAFT, REJECTED], to: SUBMITTED },
  recall: { from: [SUBMITTED], to: DRAFT },
  approve: { from: [SUBMITTED], to: APPROVED },
  reject: { from: [SUBMITTED], to: REJECTED },
  reopen: { from: [APPROVED], to: DRAFT },
});

// BR-10: entries may change only while the day is in one of these.
export const EDITABLE_STATUSES = Object.freeze([DRAFT, REJECTED]);

export function canApply(action, status) {
  return DAY_ACTIONS[action]?.from.includes(status) ?? false;
}
