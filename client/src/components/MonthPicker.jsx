import FormField from './FormField.jsx';

export default function MonthPicker({ value, onChange }) {
  return (
    <FormField label="Month">
      <input
        type="month"
        className="input"
        value={value}
        onChange={(event) => event.target.value && onChange(event.target.value)}
      />
    </FormField>
  );
}
