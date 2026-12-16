"use client";

import { useState } from "react";
import Link from "next/link";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { PomodoroTimer } from "@/components/PomodoroTimer";
import { ScheduleList } from "@/components/ScheduleList";
import { useStudentStore } from "@/lib/store";

type ContextTab = "Schedule" | "Tasks" | "Progress";

export function ContextPanel({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const [tab, setTab] = useState<ContextTab>("Schedule");
  const tasks = useStudentStore((s) => s.tasks);
  const toggleTask = useStudentStore((s) => s.toggleTask);
  const quizAttempts = useStudentStore((s) => s.quizAttempts);
  const studySessions = useStudentStore((s) => s.studySessions);

  if (!open) {
    return (
      <div className="hidden items-start border-l border-[var(--border-hairline)] bg-[var(--bg-app)] p-2 xl:flex">
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open context panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <PanelRightOpen className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  const totalStudyMins = studySessions
    .filter((s) => s.mode === "focus")
    .reduce((acc, s) => acc + s.minutes, 0);
  const avgQuiz =
    quizAttempts.length > 0
      ? Math.round(
          quizAttempts.reduce((acc, q) => acc + (q.score / q.total) * 100, 0) /
            quizAttempts.length
        )
      : 0;
  const doneTasks = tasks.filter((t) => Boolean(t.completedAt)).length;

  return (
    <aside
      aria-label="Study context"
      className="hidden w-[320px] shrink-0 flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-app)] xl:flex"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2.5">
        <div
          role="tablist"
          aria-label="Context tabs"
          className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-0.5"
        >
          {(["Schedule", "Tasks", "Progress"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 ${
                tab === item
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse context panel"
          className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <PanelRightClose className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="thin-scrollbar flex-1 overflow-y-auto p-4">
        {tab === "Schedule" && <ScheduleList />}

        {tab === "Tasks" && (
          <div>
            {tasks.length === 0 ? (
              <p className="py-4 text-[13px] text-[var(--text-muted)]">
                No tasks yet.{" "}
                <Link href="/tasks" className="text-[var(--accent)] hover:underline">
                  Add one
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {tasks.slice(0, 12).map((task) => (
                  <li key={task.id} className="flex items-center gap-2.5 py-2.5">
                    <input
                      type="checkbox"
                      checked={Boolean(task.completedAt)}
                      onChange={() => toggleTask(task.id)}
                      className="h-4 w-4 rounded accent-[var(--accent)]"
                    />
                    <span
                      className={`flex-1 truncate text-[13px] ${
                        task.completedAt
                          ? "text-[var(--text-muted)] line-through"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {task.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === "Progress" && (
          <div className="space-y-4">
            <PomodoroTimer />
            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Focus minutes
                </span>
                <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                  {totalStudyMins}m
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Avg quiz score
                </span>
                <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                  {avgQuiz}%
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[13px] text-[var(--text-secondary)]">
                  Tasks done
                </span>
                <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                  {doneTasks}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
