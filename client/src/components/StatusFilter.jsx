import FormField from './FormField.jsx';

const OPTIONS = {
  all: ['All statuses', 'draft,submitted,approved,rejected'],
  counted: ['Submitted and approved', 'submitted,approved'],
  approved: ['Approved only', 'approved'],
  submitted: ['Submitted only', 'submitted'],
  draft: ['Draft only', 'draft'],
  rejected: ['Rejected only', 'rejected'],
};

export const ALL_STATUSES = OPTIONS.all[1];
export const COUNTED_STATUSES = OPTIONS.counted[1];

export default function StatusFilter({ value, onChange }) {
  return (
    <FormField label="Status">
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
