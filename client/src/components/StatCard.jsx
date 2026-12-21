export default function StatCard({ label, value, note, tone = '' }) {
  return (
    <div className="card">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className={`my-1 font-serif text-[2rem] leading-tight font-semibold ${tone}`}>{value}</p>
      <p className="text-sm text-ink-muted">{note}</p>
    </div>
  );
}
