export function StatTile({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta: string;
}) {
  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-4">
      <div className="text-[12px] font-medium text-[var(--text-secondary)]">
        {label}
      </div>
      <div className="tabular-nums mt-1.5 text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
        {value}
      </div>
      <div className="mt-1 text-[12px] text-[var(--text-muted)]">{delta}</div>
    </div>
  );
}
