export function SkeletonLines({ count = 3 }: { count?: number }) {
  return (
    <div aria-busy="true" className="space-y-2.5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-10 animate-pulse rounded-[8px] bg-[#F4F4F5]"
        />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-busy="true"
      className="h-44 animate-pulse rounded-[12px] border border-[var(--border-hairline)] bg-[#F4F4F5]"
    />
  );
}
