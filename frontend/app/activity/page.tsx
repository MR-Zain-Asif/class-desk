"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Activity } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useStudentStore } from "@/lib/store";
import type { ActivityEvent, ActivityEventType } from "@/types";

function describeEvent(e: ActivityEvent): string {
  const m = e.meta;
  switch (e.type) {
    case "task_created":
      return `Created task: ${m.title ?? ""}`;
    case "task_completed":
      return `Completed task: ${m.title ?? ""}`;
    case "quiz_finished":
      return `Quiz ${m.topic ?? ""} ${m.score ?? 0}/${m.total ?? 0}`;
    case "note_created":
      return `Created note: ${m.title ?? ""}`;
    case "chat_started":
      return `Started chat: ${m.title ?? "New conversation"}`;
    case "chat_summarized":
      return `Summarized chat: ${m.title ?? ""}`;
    case "session_logged":
      return `Focus session: ${m.minutes ?? 0}m on ${m.subject ?? "Study"}`;
    case "card_reviewed":
      return `Reviewed flashcard`;
    case "memory_saved":
      return `Saved memory`;
    default:
      return e.type;
  }
}

export default function ActivityPage() {
  const activityLog = useStudentStore((s) => s.activityLog);
  const [filter, setFilter] = useState<"all" | ActivityEventType>("all");

  const filtered =
    filter === "all"
      ? activityLog
      : activityLog.filter((e) => e.type === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Activity Timeline
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Chronological log of every study action stored in your browser.
          </p>
        </div>

        <select
          aria-label="Filter activity"
          value={filter}
          onChange={(e) => setFilter(e.target.value as "all" | ActivityEventType)}
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px]"
        >
          <option value="all">All events</option>
          <option value="task_completed">Tasks completed</option>
          <option value="quiz_finished">Quizzes finished</option>
          <option value="session_logged">Study sessions</option>
          <option value="note_created">Notes created</option>
          <option value="memory_saved">Memories saved</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activity recorded yet"
          description="Complete a task, take a quiz, or run a focus session to see your timeline."
        />
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-4">
          {filtered.map((ev) => (
            <li key={ev.id} className="flex items-center justify-between gap-4 py-3 text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                {describeEvent(ev)}
              </span>
              <span className="shrink-0 text-[12px] text-[var(--text-muted)]">
                {format(new Date(ev.ts), "MMM d, h:mm a")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
