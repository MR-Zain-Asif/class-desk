"use client";

import { useState } from "react";
import { useStudentStore } from "@/lib/store";

export function OnboardingModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const profile = useStudentStore((s) => s.profile);
  const updateProfile = useStudentStore((s) => s.updateProfile);

  const [name, setName] = useState(profile.name);
  const [level, setLevel] = useState(profile.level);
  const [goal, setGoal] = useState(profile.goals.join(", "));
  const [examTitle, setExamTitle] = useState(profile.exams[0]?.title ?? "");
  const [examDate, setExamDate] = useState(profile.exams[0]?.date ?? "");

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || "Student",
      level: level.trim() || "Intermediate",
      goals: goal
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean),
      exams:
        examTitle.trim() && examDate
          ? [{ id: "ex_1", title: examTitle.trim(), date: examDate }]
          : profile.exams,
      onboardingCompleted: true,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090B]/25 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Student profile setup"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-md space-y-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6 shadow-sm"
      >
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Welcome to Student Helper
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Personalize your study profile. Everything stays in your browser.
          </p>
        </div>

        <div>
          <label className="block text-[13px] font-medium text-[var(--text-primary)]">
            Your Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[13px] font-medium text-[var(--text-primary)]">
            Level
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label className="block text-[13px] font-medium text-[var(--text-primary)]">
            Study Goals (comma-separated)
          </label>
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-primary)]">
              Next Exam
            </label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="e.g. Midterm"
              className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[13px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--text-primary)]">
              Exam Date
            </label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[13px] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              updateProfile({ onboardingCompleted: true });
              onClose();
            }}
            className="rounded-[8px] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Skip
          </button>
          <button
            type="submit"
            className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
          >
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}
