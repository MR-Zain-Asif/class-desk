"use client";

import { useState } from "react";
import { PenTool } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import { requestEssayFeedback } from "@/lib/api";

export default function WritingPage() {
  const [essay, setEssay] = useState("");
  const [rubric, setRubric] = useState("clarity, structure, grammar, argument");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    score_out_of_10: number;
    strengths: string[];
    issues: string[];
    improved_excerpt: string;
  } | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!essay.trim() || loading) return;
    setLoading(true);
    try {
      setFeedback(await requestEssayFeedback(essay, rubric));
    } catch {
      toast.error("Could not evaluate writing");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Writing Feedback
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Paste your essay or paragraph for rubric scoring and targeted rewrites.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleAnalyze(e)}
        className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5"
      >
        <div>
          <label className="block text-[13px] font-medium">Essay / Draft</label>
          <textarea
            rows={7}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder="Paste your draft here..."
            className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 text-[14px] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[12px] font-medium">Rubric</label>
            <input
              type="text"
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              className="mt-1 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !essay.trim()}
            className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-40"
          >
            {loading ? "Reviewing..." : "Get feedback"}
          </button>
        </div>
      </form>

      {loading ? (
        <SkeletonLines count={4} />
      ) : !feedback ? (
        <EmptyState
          icon={PenTool}
          title="No draft reviewed"
          description="Paste your writing above to get a rubric score and suggested rewrite."
        />
      ) : (
        <div className="space-y-5 rounded-[12px] border border-[var(--border-hairline)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <span className="text-[15px] font-semibold">Rubric Score</span>
            <span className="tabular-nums text-[22px] font-semibold text-[var(--accent)]">
              {feedback.score_out_of_10} / 10
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-[13px]">
            <div>
              <h2 className="font-semibold text-[var(--success)]">Strengths</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {feedback.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-semibold text-[var(--error)]">Issues to Fix</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {feedback.issues.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-[8px] bg-[var(--accent-tint)] p-4">
            <div className="text-[12px] font-semibold text-[var(--accent)]">
              Improved Excerpt
            </div>
            <p className="mt-1 text-[14px] text-[var(--text-primary)]">
              {feedback.improved_excerpt}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
