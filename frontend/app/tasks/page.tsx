"use client";

import { useState } from "react";
import { CheckSquare } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { TaskRow } from "@/components/TaskRow";
import { useStudentStore } from "@/lib/store";
import type { TaskPriority, TaskRecord } from "@/types";

type TaskFilter = "All" | "Active" | "Done";

function parseNaturalDate(raw: string): { title: string; dueAt: string | null } {
  const lower = raw.toLowerCase();
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  if (lower.includes(" today")) {
    return { title: raw.replace(/\s+today\b/i, "").trim(), dueAt: fmt(today) };
  }
  if (lower.includes(" tomorrow")) {
    return {
      title: raw.replace(/\s+tomorrow\b/i, "").trim(),
      dueAt: fmt(new Date(today.getTime() + 86400000)),
    };
  }
  return { title: raw.trim(), dueAt: null };
}

function classify(t: TaskRecord): "Overdue" | "Today" | "Upcoming" | "Done" {
  if (t.completedAt) return "Done";
  if (!t.dueAt) return "Upcoming";
  const parsed = Date.parse(t.dueAt);
  if (Number.isNaN(parsed)) return "Upcoming";
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = start + 86400000 - 1;
  if (parsed < start) return "Overdue";
  if (parsed <= end) return "Today";
  return "Upcoming";
}

export default function TasksPage() {
  const tasks = useStudentStore((s) => s.tasks);
  const addTask = useStudentStore((s) => s.addTask);
  const toggleTask = useStudentStore((s) => s.toggleTask);
  const deleteTask = useStudentStore((s) => s.deleteTask);
  const reorderTasks = useStudentStore((s) => s.reorderTasks);

  const [filter, setFilter] = useState<TaskFilter>("All");
  const [quickInput, setQuickInput] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dragId, setDragId] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    const { title, dueAt } = parseNaturalDate(quickInput);
    addTask(title, dueDate || dueAt, priority, "manual");
    setQuickInput("");
    setDueDate("");
    toast.success("Task added");
  };

  const visible = tasks.filter((t) => {
    if (filter === "Active") return !t.completedAt;
    if (filter === "Done") return Boolean(t.completedAt);
    return true;
  });

  const groups: ("Overdue" | "Today" | "Upcoming" | "Done")[] = [
    "Overdue",
    "Today",
    "Upcoming",
    "Done",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Tasks
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Track deadlines, drag to prioritize, and log completions.
          </p>
        </div>

        <div className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1">
          {(["All", "Active", "Done"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-[6px] px-3 py-1 text-[12px] font-medium ${
                filter === item
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3"
      >
        <input
          type="text"
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          placeholder='Quick add: "Finish RAG notes tomorrow"...'
          className="min-w-[200px] flex-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[14px] focus:border-[var(--accent)] focus:outline-none"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[12px]"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[12px]"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          disabled={!quickInput.trim()}
          className="rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-white disabled:opacity-40"
        >
          Add
        </button>
      </form>

      {visible.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={filter === "All" ? "No tasks yet" : `No ${filter.toLowerCase()} tasks`}
          description="Add a task above to start tracking your deadlines."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => {
            const items = visible.filter((t) => classify(t) === g);
            if (items.length === 0) return null;
            return (
              <section key={g}>
                <div className="mb-2 flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                  <h2
                    className={`text-[12px] font-semibold uppercase tracking-wider ${
                      g === "Overdue" ? "text-[var(--error)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {g}
                  </h2>
                  <span className="tabular-nums text-[12px] text-[var(--text-muted)]">
                    {items.length}
                  </span>
                </div>
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {items.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      isOverdue={g === "Overdue"}
                      onToggle={toggleTask}
                      onDelete={(id) => {
                        deleteTask(id);
                        toast.success("Task removed");
                      }}
                      onDragStart={setDragId}
                      onDrop={(targetId) => {
                        if (dragId && dragId !== targetId) reorderTasks(dragId, targetId);
                        setDragId(null);
                      }}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
