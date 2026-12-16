"use client";

import { useEffect, useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { Calendar, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import { generateDailyPlan } from "@/lib/api";
import { useStudentStore } from "@/lib/store";
import type { DailyPlan } from "@/types";

export default function PlannerPage() {
  const exams = useStudentStore((s) => s.profile.exams);
  const studyBlocks = useStudentStore((s) => s.studyBlocks);
  const tasks = useStudentStore((s) => s.tasks);
  const addStudyBlock = useStudentStore((s) => s.addStudyBlock);

  const [minutes, setMinutes] = useState(120);
  const [focus, setFocus] = useState("");
  const [dailyPlan, setDailyPlan] = useState<DailyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    void Promise.resolve().then(() => setNowMs(Date.now()));
  }, []);

  const handleGenerateToday = async () => {
    setLoading(true);
    try {
      const res = await generateDailyPlan(minutes, focus);
      setDailyPlan(res);
      const todayStr = new Date().toISOString().slice(0, 10);
      for (const blk of res.blocks) {
        addStudyBlock(blk.task, todayStr, blk.time_slot, blk.minutes);
      }
      toast.success("Generated today's study blocks");
    } catch {
      toast.error("Could not generate daily plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Study Planner
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Exam countdowns, scheduled study blocks, and AI daily planning.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            min={30}
            max={480}
            step={30}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value) || 120)}
            aria-label="Available minutes today"
            className="tabular-nums w-20 rounded-[8px] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[13px]"
          />
          <input
            type="text"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            placeholder="Focus topic (optional)"
            className="rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[13px]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerateToday()}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{loading ? "Planning..." : "Generate today's plan"}</span>
          </button>
        </div>
      </div>

      {/* Exam countdown tiles */}
      {exams.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {exams.map((ex) => {
            const daysLeft = nowMs
              ? differenceInCalendarDays(new Date(ex.date), new Date(nowMs))
              : null;
            return (
              <div
                key={ex.id}
                className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-4"
              >
                <div className="text-[12px] text-[var(--text-secondary)]">
                  {ex.title}
                </div>
                <div className="tabular-nums mt-1 text-[22px] font-semibold text-[var(--accent)]">
                  {daysLeft === null
                    ? "—"
                    : daysLeft >= 0
                      ? `${daysLeft}d left`
                      : "Completed"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">{ex.date}</div>
              </div>
            );
          })}
        </div>
      )}

      {loading && <SkeletonLines count={3} />}

      {dailyPlan && (
        <section className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Today&apos;s AI Plan
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            {dailyPlan.priority_note}
          </p>
          <ul className="mt-4 divide-y divide-[var(--border-hairline)]">
            {dailyPlan.blocks.map((b, i) => (
              <li key={i} className="flex items-center justify-between gap-4 py-2.5 text-[13px]">
                <div>
                  <span className="font-medium text-[var(--text-primary)]">
                    {b.task}
                  </span>
                  <div className="text-[12px] text-[var(--text-muted)]">{b.reason}</div>
                </div>
                <div className="text-right">
                  <span className="tabular-nums font-medium text-[var(--accent)]">
                    {b.time_slot}
                  </span>
                  <div className="tabular-nums text-[11px] text-[var(--text-muted)]">
                    {b.minutes}m
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Scheduled blocks & open tasks */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
          Scheduled Blocks &amp; Deadlines
        </h2>
        {studyBlocks.length === 0 && tasks.filter((t) => t.dueAt && !t.completedAt).length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nothing scheduled yet"
            description="Click 'Generate today's plan' above to schedule focused study blocks."
          />
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] px-4">
            {studyBlocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-3 text-[13px]">
                <span className="font-medium text-[var(--text-primary)]">{b.title}</span>
                <span className="tabular-nums text-[12px] text-[var(--text-secondary)]">
                  {b.date} &middot; {b.startTime} ({b.minutes}m)
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
