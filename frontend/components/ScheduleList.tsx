"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AddCourseModal } from "@/components/AddCourseModal";
import { SkeletonLines } from "@/components/Skeletons";
import { fetchSchedule } from "@/lib/api";
import type { ScheduleItem } from "@/types";

export function ScheduleList() {
  const [courses, setCourses] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const reload = useCallback(() => {
    fetchSchedule()
      .then((data) => {
        setCourses(data);
        setError(null);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load schedule."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    fetchSchedule()
      .then((data) => {
        if (active) {
          setCourses(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load schedule."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    window.addEventListener("student-helper:schedule-updated", reload);
    return () => {
      active = false;
      window.removeEventListener("student-helper:schedule-updated", reload);
    };
  }, [reload]);

  if (loading) return <SkeletonLines count={4} />;

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-3 text-[12px] text-[var(--error)]"
      >
        {error}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Courses ({courses.length})
        </span>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Plus className="h-3 w-3" strokeWidth={1.5} />
          <span>Add course</span>
        </button>
      </div>

      {courses.length === 0 ? (
        <p className="text-[13px] text-[var(--text-muted)]">
          No classes scheduled.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {courses.map((course) => (
            <div key={course.name} className="py-3 first:pt-1 last:pb-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {course.day ?? "Weekly"}
                </span>
                {course.isNext && (
                  <span className="rounded-full bg-[var(--accent-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                    Next class in 2 days
                  </span>
                )}
              </div>
              <div className="mt-1 text-[13px] font-medium text-[var(--text-primary)]">
                {course.name}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)]">
                {course.timing}
              </div>
            </div>
          ))}
        </div>
      )}

      <AddCourseModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
