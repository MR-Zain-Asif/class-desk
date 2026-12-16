"use client";

import { CheckSquare, Download, Lightbulb } from "lucide-react";
import type { StudyPlan } from "@/types";

export function PlanTimeline({
  plan,
  deadline,
  onSaveToTasks,
  savingTasks,
}: {
  plan: StudyPlan;
  deadline?: string;
  onSaveToTasks: () => void;
  savingTasks?: boolean;
}) {
  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Study Timeline
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
            {plan.topics.length} {plan.topics.length === 1 ? "topic" : "topics"} &middot;{" "}
            <span className="tabular-nums">{plan.hours_per_topic}h</span> per topic
            {deadline ? ` · Target: ${deadline}` : ""}
          </p>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Total Hours
          </div>
          <div className="tabular-nums text-[24px] font-semibold tracking-[-0.01em] text-[var(--accent)]">
            {plan.total_hours}h
          </div>
        </div>
      </div>

      {/* Vertical timeline */}
      <ol className="mt-5 space-y-0">
        {plan.topics.map((topic, idx) => {
          const isLast = idx === plan.topics.length - 1;
          return (
            <li key={`${topic}-${idx}`} className="relative flex gap-3.5 pb-5 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] top-4 bottom-0 w-px bg-[var(--border-hairline)]"
                />
              )}
              <span
                aria-hidden="true"
                className="relative z-10 mt-1.5 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-app)]"
              />
              <div className="flex flex-1 items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-medium text-[var(--text-primary)]">
                    {topic}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)]">
                    Step {idx + 1}
                  </div>
                </div>
                <span className="tabular-nums rounded-full bg-[var(--bg-sidebar)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                  {plan.hours_per_topic}h
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Tip callout (no nested bordered card—subtle tinted row) */}
      <div className="mt-5 flex items-start gap-2.5 rounded-[8px] bg-[var(--accent-tint)] p-3.5">
        <Lightbulb
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="text-[13px] text-[var(--text-primary)]">{plan.tip}</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-4 print:hidden">
        <button
          type="button"
          disabled={savingTasks}
          onClick={onSaveToTasks}
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <CheckSquare className="h-4 w-4" strokeWidth={1.5} />
          <span>{savingTasks ? "Saving..." : "Save to tasks"}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Download className="h-4 w-4" strokeWidth={1.5} />
          <span>Export PDF</span>
        </button>
      </div>
    </div>
  );
}
