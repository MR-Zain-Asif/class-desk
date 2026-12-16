import { ArrowUpRight, type LucideIcon } from "lucide-react";

export function SuggestionTile({
  icon: Icon,
  title,
  description,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex flex-col items-start rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-4 text-left transition-colors duration-150 hover:border-[#D4D4D8] hover:bg-[var(--bg-sidebar)] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      <div className="flex w-full items-center justify-between">
        <Icon className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
        <ArrowUpRight
          className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </div>
      <span className="mt-2.5 text-[13px] font-semibold text-[var(--text-primary)]">
        {title}
      </span>
      <span className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
        {description}
      </span>
    </button>
  );
}
