// `mark` is printed in the cell beside the hours.
export const CELL_FLAGS = {
  ok: { label: 'Full day (8 to 10 hours)', mark: '✓' },
  under: { label: 'Under 8 hours', mark: 'U' },
  missing: { label: 'Missing', mark: 'M' },
  pending: { label: 'Waiting for approval', mark: 'P' },
  rejected: { label: 'Rejected', mark: 'R' },
  holiday: { label: 'Holiday', mark: 'H' },
  weekend: { label: 'Weekend', mark: 'W' },
  future: { label: 'Future', mark: '·' },
};
