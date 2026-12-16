"use client";

import { useState } from "react";
import { Check, RotateCw } from "lucide-react";
import type { GlossaryItem } from "@/types";

export function FlashCard({
  item,
  onMark,
}: {
  item: GlossaryItem;
  onMark?: (result: "knew" | "review") => void;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        aria-pressed={flipped}
        className="perspective-1000 block h-[210px] w-full rounded-[12px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <div
          className={`transform-style-3d relative h-full w-full transition-transform duration-150 ease-out ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6 text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Term (click to flip)
            </span>
            <span className="mt-2 text-[22px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              {item.term}
            </span>
          </div>

          {/* Back */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-6 text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Definition
            </span>
            <p className="mt-2 max-w-md text-[14px] text-[var(--text-primary)]">
              {item.meaning}
            </p>
          </div>
        </div>
      </button>

      {onMark && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              onMark("review");
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Review again</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              onMark("knew");
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--success)]/30 bg-[var(--success)]/10 px-3.5 py-2 text-[13px] font-medium text-[var(--success)] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Knew it</span>
          </button>
        </div>
      )}
    </div>
  );
}
