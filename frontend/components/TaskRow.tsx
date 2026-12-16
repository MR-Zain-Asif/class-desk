"use client";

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
  onDragOver,
  onDrop,
}: {
  task: TaskRecord;
  isOverdue: boolean;
  onToggle: (task: TaskRecord) => void;
  onDelete?: (id: string) => void;
  onDragStart?: (id: string) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (id: string) => void;
}) {
  return (
    <li
      draggable
      onDragStart={() => onDragStart?.(task.id)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver?.(e);
      }}
      onDrop={() => onDrop?.(task.id)}
      className="group flex items-center justify-between gap-3 py-2.5 transition-colors duration-150 hover:bg-[var(--bg-hover)]/60 px-2 rounded-[8px]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <GripVertical
          className="h-3.5 w-3.5 shrink-0 cursor-grab text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
          strokeWidth={1.5}
          aria-hidden="true"
        />

        <button
          type="button"
          role="checkbox"
          aria-checked={task.done}
          aria-label={`Mark "${task.title}" as ${task.done ? "active" : "done"}`}
          onClick={() => onToggle(task)}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            task.done
              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
              : "border-[var(--text-muted)] bg-[var(--bg-app)]"
          }`}
        >
          {task.done && <Check className="h-3 w-3" strokeWidth={2} />}
        </button>

        <span
          aria-label={`Priority ${task.priority}`}
          className={`h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[task.priority]}`}
        />

        <span
          className={`truncate text-[14px] transition-colors duration-150 ${
            task.done
              ? "text-[var(--text-muted)] line-through"
              : "text-[var(--text-primary)]"
          }`}
        >
          {task.title}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {task.due && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              isOverdue
                ? "bg-[var(--error)]/10 text-[var(--error)]"
                : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)] border border-[var(--border-hairline)]"
            }`}
          >
            {task.due}
          </span>
        )}

        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete ${task.title}`}
            className="rounded p-1 text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus:opacity-100 hover:bg-[var(--bg-hover)] hover:text-[var(--error)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}
      </div>
    </li>
  );
}
