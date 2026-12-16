"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { ScheduleList } from "@/components/ScheduleList";
import { SkeletonLines } from "@/components/Skeletons";
import { fetchDashboardStats, fetchTasks, updateTask } from "@/lib/api";
import type { DashboardStats, TaskRecord } from "@/types";

type ContextTab = "Schedule" | "Tasks" | "Progress";

export function ContextPanel({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const [tab, setTab] = useState<ContextTab>("Schedule");
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    if (!open) return;
    if (tab === "Tasks") {
      let active = true;
      void Promise.resolve().then(() => setTasksLoading(true));
      fetchTasks()
        .then((data) => {
          if (active) setTasks(data);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setTasksLoading(false);
        });
      return () => {
        active = false;
      };
    }
    if (tab === "Progress") {
      let active = true;
      fetchDashboardStats("7d")
        .then((data) => {
          if (active) setStats(data);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [open, tab]);

  if (!open) {
    return (
      <div className="hidden xl:flex items-start border-l border-[var(--border-hairline)] bg-[var(--bg-app)] p-2">
        <button
          type="button"
          onClick={onToggle}
          aria-label="Open context panel"
          title="Open context panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <PanelRightOpen className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Study context"
      className="hidden xl:flex w-[320px] shrink-0 flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-app)]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-2.5">
        <div role="tablist" aria-label="Context tabs" className="flex gap-1">
          {(["Schedule", "Tasks", "Progress"] as const).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={`rounded-[8px] px-2.5 py-1 text-[12px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                tab === item
                  ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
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
          className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <PanelRightClose className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="thin-scrollbar flex-1 overflow-y-auto p-4">
        {tab === "Schedule" && <ScheduleList />}

        {tab === "Tasks" && (
          <div className="space-y-3">
            {tasksLoading ? (
              <SkeletonLines count={3} />
            ) : tasks.length === 0 ? (
              <div className="py-4 text-[13px] text-[var(--text-muted)]">
                No tasks yet.{" "}
                <Link href="/tasks" className="text-[var(--accent)] hover:underline">
                  Add one
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-2.5 py-2.5">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => {
                        void updateTask(task.id, { done: !task.done }).then(
                          (updated) =>
                            setTasks((prev) =>
                              prev.map((t) => (t.id === updated.id ? updated : t))
                            )
                        );
                      }}
                      className="h-4 w-4 rounded border-[var(--border-hairline)] accent-[var(--accent)]"
                    />
                    <span
                      className={`flex-1 truncate text-[13px] ${
                        task.done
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
            {!stats ? (
              <SkeletonLines count={3} />
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    Weekly study
                  </span>
                  <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                    {stats.studyHours}h
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    Avg quiz score
                  </span>
                  <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                    {stats.avgScore}%
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    Tasks done
                  </span>
                  <span className="tabular-nums text-[14px] font-semibold text-[var(--text-primary)]">
                    {stats.tasksDone}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
