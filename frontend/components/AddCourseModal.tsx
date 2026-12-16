"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useStudentStore } from "@/lib/store";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function AddCourseModal({
  open,
  initialCourseName = "",
  onClose,
  onAdded,
}: {
  open: boolean;
  initialCourseName?: string;
  onClose: () => void;
  onAdded?: (name: string, timing: string) => void;
}) {
  const addScheduleCourse = useStudentStore((s) => s.addScheduleCourse);
  const addTask = useStudentStore((s) => s.addTask);

  const [courseName, setCourseName] = useState(initialCourseName);
  const [selectedDays, setSelectedDays] = useState<string[]>(["Sat"]);
  const [timeRange, setTimeRange] = useState("3-6 PM");
  const [createPrepTask, setCreatePrepTask] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = courseName.trim();
    const cleanTime = timeRange.trim();
    if (!cleanName || selectedDays.length === 0 || !cleanTime) {
      setError("Please enter a course name, at least one day, and a time.");
      return;
    }

    const formattedTiming = `${selectedDays.join(" & ")}, ${cleanTime}`;
    addScheduleCourse(cleanName, formattedTiming);
    if (createPrepTask) {
      addTask(`Prepare for ${cleanName} class`, null, "medium", "ai");
    }
    toast.success(`Added ${cleanName} (${formattedTiming})`);
    onAdded?.(cleanName, formattedTiming);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/25 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-course-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2
            id="add-course-title"
            className="text-[16px] font-semibold text-[var(--text-primary)]"
          >
            Add Course to Schedule
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[8px] p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="modal-course-name"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Course Name
            </label>
            <input
              id="modal-course-name"
              type="text"
              autoFocus
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="e.g. Agentic AI"
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[14px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-[13px] font-medium text-[var(--text-primary)]">
              Class Days
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {DAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className={`rounded-[8px] border px-2.5 py-1 text-[12px] font-medium ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-course-time"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Time
            </label>
            <input
              id="modal-course-time"
              type="text"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              placeholder="e.g. 3-6 PM"
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[14px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={createPrepTask}
              onChange={(e) => setCreatePrepTask(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>Automatically add a prep task to Tasks</span>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 px-3 py-2 text-[12px] text-[var(--error)]"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
            >
              Save course
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
