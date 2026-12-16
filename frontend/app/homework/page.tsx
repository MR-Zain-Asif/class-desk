"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import { requestHomeworkStep } from "@/lib/api";

export default function HomeworkPage() {
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    hints: string[];
    next_step: string;
    full_solution?: string | null;
  } | null>(null);

  const runStep = async (revealFull: boolean) => {
    if (!problem.trim()) return;
    setLoading(true);
    try {
      setResult(await requestHomeworkStep(problem, attempt, revealFull));
    } catch {
      toast.error("Could not generate homework step");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Homework Helper
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Learn step-by-step with hints first. Full solutions appear only when requested.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runStep(false);
        }}
        className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5"
      >
        <div>
          <label className="block text-[13px] font-medium">Problem</label>
          <textarea
            rows={4}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="Paste your math, coding, or science question..."
            className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[13px] font-medium">
            Your Attempt (optional)
          </label>
          <textarea
            rows={2}
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
            placeholder="Share what you tried so far..."
            className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={loading || !problem.trim()}
            className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-40"
          >
            {loading ? "Thinking..." : "Get hint & next step"}
          </button>
          <button
            type="button"
            disabled={loading || !problem.trim()}
            onClick={() => void runStep(true)}
            className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          >
            Reveal full solution
          </button>
        </div>
      </form>

      {loading ? (
        <SkeletonLines count={3} />
      ) : !result ? (
        <EmptyState
          icon={BookOpen}
          title="No problem submitted"
          description="Enter a question above to get guided hints without spoiling the answer."
        />
      ) : (
        <div className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] p-6">
          <div>
            <h2 className="text-[14px] font-semibold">Hints</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] text-[var(--text-secondary)]">
              {result.hints.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <h2 className="text-[14px] font-semibold">Next Step</h2>
            <p className="mt-1 text-[14px] text-[var(--text-primary)]">
              {result.next_step}
            </p>
          </div>
          {result.full_solution && (
            <div className="border-t border-[var(--border-hairline)] pt-4">
              <h2 className="text-[14px] font-semibold text-[var(--accent)]">
                Full Solution
              </h2>
              <p className="mt-1 whitespace-pre-wrap text-[14px] text-[var(--text-primary)]">
                {result.full_solution}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
