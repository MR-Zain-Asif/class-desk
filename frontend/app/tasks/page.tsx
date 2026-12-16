"use client";

import { useEffect, useState } from "react";
import { CheckSquare } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import { TaskRow } from "@/components/TaskRow";
import { createTask, fetchTasks, updateTask } from "@/lib/api";
import type { TaskPriority, TaskRecord } from "@/types";

type TaskFilter = "All" | "Active" | "Done";

function parseNaturalDate(rawTitle: string): { title: string; inferredDue: string | null } {
  const lower = rawTitle.toLowerCase();
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  if (lower.includes(" today")) {
    return {
      title: rawTitle.replace(/\s+today\b/i, "").trim(),
      inferredDue: fmt(today),
    };
  }
  if (lower.includes(" tomorrow")) {
    const tmr = new Date(today.getTime() + 86400000);
    return {
      title: rawTitle.replace(/\s+tomorrow\b/i, "").trim(),
      inferredDue: fmt(tmr),
    };
  }
  return { title: rawTitle.trim(), inferredDue: null };
}

function classifyTask(task: TaskRecord): "Overdue" | "Today" | "Upcoming" | "Done" {
  if (task.done) return "Done";
  if (!task.due) return "Upcoming";
  const parsed = Date.parse(task.due);
  if (Number.isNaN(parsed)) return "Upcoming";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 86400000 - 1;
  if (parsed < startOfToday) return "Overdue";
  if (parsed <= endOfToday) return "Today";
  return "Upcoming";
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [filter, setFilter] = useState<TaskFilter>("All");
  const [quickInput, setQuickInput] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchTasks()
      .then((data) => {
        if (active) {
          setTasks(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load tasks.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim() || submitting) return;

    const { title, inferredDue } = parseNaturalDate(quickInput);
    const finalDue = dueDate || inferredDue || undefined;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createTask(title, finalDue, priority);
      setTasks((prev) => [created, ...prev]);
      setQuickInput("");
      setDueDate("");
      toast.success("Task added");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add task.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (task: TaskRecord) => {
    setError(null);
    try {
      const updated = await updateTask(task.id, { done: !task.done });
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...updated, priority: t.priority } : t))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update task.");
    }
  };

  const handleDelete = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    toast.success("Task removed");
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    setTasks((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === dragId);
      const toIdx = prev.findIndex((t) => t.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setDragId(null);
  };

  const visibleTasks = tasks.filter((t) => {
    if (filter === "Active") return !t.done;
    if (filter === "Done") return t.done;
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
            Track deadlines, drag to prioritize, and keep assignments on schedule.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter tasks"
          className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1"
        >
          {(["All", "Active", "Done"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={`rounded-[6px] px-3 py-1 text-[12px] font-medium transition-colors duration-150 ${
                filter === item
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Inline quick-add */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3"
      >
        <label htmlFor="quick-add-task" className="sr-only">
          Add task
        </label>
        <input
          id="quick-add-task"
          type="text"
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          placeholder='Quick add: "Review RAG notes tomorrow"...'
          disabled={submitting}
          className="min-w-[200px] flex-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
        />

        <input
          type="date"
          aria-label="Due date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        />

        <select
          aria-label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <button
          type="submit"
          disabled={submitting || !quickInput.trim()}
          className="rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {submitting ? "Adding..." : "Add"}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-3.5 text-[13px] text-[var(--error)]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonLines count={4} />
      ) : visibleTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={filter === "All" ? "No tasks yet" : `No ${filter.toLowerCase()} tasks`}
          description="Use the quick-add bar above to create your first study task."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((groupName) => {
            const items = visibleTasks.filter((t) => classifyTask(t) === groupName);
            if (items.length === 0) return null;
            return (
              <section key={groupName} aria-label={`${groupName} tasks`}>
                <div className="mb-2 flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                  <h2
                    className={`text-[12px] font-semibold uppercase tracking-wider ${
                      groupName === "Overdue"
                        ? "text-[var(--error)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {groupName}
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
                      isOverdue={groupName === "Overdue"}
                      onToggle={(t) => void handleToggle(t)}
                      onDelete={handleDelete}
                      onDragStart={(id) => setDragId(id)}
                      onDrop={handleDrop}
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
