"use client";

import { format } from "date-fns";
import { Check, GripVertical, Trash2 } from "lucide-react";
import type { TaskPriority, TaskRecord } from "@/types";

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-[#DC2626]",
  medium: "bg-[#D97706]",
  low: "bg-[#A1A1AA]",
};

export function TaskRow({
  task,
  isOverdue,
  onToggle,
  onDelete,
  onDragStart,
  onDrop,
}: {
  task: TaskRecord;
  isOverdue: boolean;
  onToggle: (id: string) => void;
  onDelete?: (id: string) => void;
  onDragStart?: (id: string) => void;
  onDrop?: (id: string) => void;
}) {
  const isDone = Boolean(task.completedAt);

  return (
    <li
      draggable
      onDragStart={() => onDragStart?.(task.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDrop?.(task.id)}
      className="group flex items-center justify-between gap-3 rounded-[8px] px-2 py-2.5 transition-colors duration-150 hover:bg-[var(--bg-hover)]/60"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <GripVertical
          className="h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--text-muted)] opacity-0 group-hover:opacity-100"
          strokeWidth={1.5}
        />

        <button
          type="button"
          role="checkbox"
          aria-checked={isDone}
          onClick={() => onToggle(task.id)}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150 ${
            isDone
              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
              : "border-[var(--text-muted)] bg-[var(--bg-app)]"
          }`}
        >
          {isDone && <Check className="h-3 w-3" strokeWidth={2} />}
        </button>

        <span className={`h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[task.priority]}`} />

        <div className="min-w-0 flex-1">
          <div
            className={`truncate text-[14px] ${
              isDone ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"
            }`}
          >
            {task.title}
          </div>
          {task.completedAt && (
            <div className="text-[11px] text-[var(--text-muted)]">
              Completed {format(new Date(task.completedAt), "MMM d, h:mm a")}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {task.dueAt && !isDone && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isOverdue
                ? "bg-[var(--error)]/10 text-[var(--error)]"
                : "border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-secondary)]"
            }`}
          >
            {task.dueAt}
          </span>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete ${task.title}`}
            className="rounded p-1 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--error)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}
      </div>
    </li>
  );
}
