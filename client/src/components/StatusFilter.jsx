import FormField from './FormField.jsx';

const OPTIONS = {
  all: ['All statuses', 'draft,submitted,approved,rejected'],
  counted: ['Submitted + approved', 'submitted,approved'],
  approved: ['Approved only', 'approved'],
  submitted: ['Submitted only', 'submitted'],
  draft: ['Draft only', 'draft'],
  rejected: ['Rejected only', 'rejected'],
};

export const ALL_STATUSES = OPTIONS.all[1];
export const COUNTED_STATUSES = OPTIONS.counted[1];

// The status choice as it reads in a page subtitle: "submitted and approved".
export function statusPhrase(value) {
  if (value === COUNTED_STATUSES) return 'submitted and approved';
  if (value === ALL_STATUSES) return 'all statuses';
  const option = Object.values(OPTIONS).find(([, statuses]) => statuses === value);
  return option ? option[0].replace(' only', '').toLowerCase() : 'selected statuses';
}

export default function StatusFilter({ value, onChange }) {
  return (
    <FormField label="Status" className="w-48">
      <select className="input" value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.values(OPTIONS).map(([label, statuses]) => (
          <option key={statuses} value={statuses}>
            {label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
