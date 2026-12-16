"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import type { ToolStep } from "@/types";

export function ToolSteps({ steps }: { steps: ToolStep[] }) {
  const [expanded, setExpanded] = useState(false);

  if (steps.length === 0) return null;

  const allDone = steps.every((s) => s.status === "done");
  const primaryName = steps[steps.length - 1]?.name ?? "tool";

  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {allDone ? (
          <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.5} />
        ) : (
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-[var(--accent)]"
            strokeWidth={1.5}
          />
        )}
        <span>
          {allDone ? `Used ${primaryName}` : `Running ${primaryName}...`}
          {steps.length > 1 ? ` (+${steps.length - 1})` : ""}
        </span>
        {expanded ? (
          <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.5} />
        ) : (
          <ChevronRight className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.5} />
        )}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3 font-mono text-[12px] text-[var(--text-secondary)]">
          {steps.map((step) => (
            <div key={step.id} className="space-y-1">
              <div className="font-semibold text-[var(--text-primary)]">
                {step.name}
              </div>
              {step.input && Object.keys(step.input).length > 0 && (
                <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-[var(--text-secondary)]">
                  input: {JSON.stringify(step.input)}
                </pre>
              )}
              {step.output && (
                <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-[var(--text-muted)]">
                  output: {step.output}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
