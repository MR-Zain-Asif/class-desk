"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AddCourseModal } from "@/components/AddCourseModal";
import { useStudentStore } from "@/lib/store";

export function ScheduleList() {
  const courses = useStudentStore((s) => s.schedule);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Courses ({courses.length})
        </span>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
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
