export default function HoursInput(props) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min="0.25"
      max="10"
      step="0.25"
      className="input"
      {...props}
    />
  );
}
