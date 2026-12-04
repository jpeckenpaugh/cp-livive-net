export function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="state state--empty">
      <strong>{title}</strong>
      {hint && <p>{hint}</p>}
    </div>
  );
}
