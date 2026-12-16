import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-[#FAFAFA] px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-[#FFFFFF] text-[#525252]">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <h2 className="mt-3 text-[15px] font-semibold text-[#0A0A0A]">{title}</h2>
      <p className="mt-1 max-w-sm text-[13px] text-[#525252]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
