export default function ReviewNotice({ day }) {
  if (!day.reviewComment) return null;

  return (
    <div role="note" className="rounded-lg border border-danger-soft bg-danger-wash p-5 text-danger">
      <p className="text-sm font-semibold">
        {day.status === 'rejected' ? 'Rejected' : 'Reviewer comment'}
        {day.reviewedBy && ` by ${day.reviewedBy}`}
      </p>
      <p className="text-sm break-words">“{day.reviewComment}”</p>
    </div>
  );
}
