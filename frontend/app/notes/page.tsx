"use client";

import { useState } from "react";
import { Check, Copy, FileText, Layers } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import { saveCustomFlashcards, summarizeNotes } from "@/lib/api";

export default function NotesPage() {
  const [notes, setNotes] = useState("");
  const [summary, setSummary] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = notes.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const bullets = await summarizeNotes(trimmed);
      setSummary(bullets);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not summarize notes."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary.map((b) => `- ${b}`).join("\n"));
    setCopied(true);
    toast.success("Summary copied");
    setTimeout(() => setCopied(false), 1500);
  };

  const handleCreateFlashcards = () => {
    if (!summary || summary.length === 0) return;
    const cards = summary.map((bullet, idx) => {
      const parts = bullet.split(":");
      return parts.length > 1
        ? { term: parts[0].trim(), meaning: parts.slice(1).join(":").trim() }
        : { term: `Note Takeaway ${idx + 1}`, meaning: bullet };
    });
    saveCustomFlashcards(cards);
    toast.success(`Created ${cards.length} flashcards (view in Quiz → Flashcards)`);
  };

  const keyTerms =
    summary?.map((s) => s.split(":")[0]?.trim()).filter(Boolean).slice(0, 5) ??
    [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Notes Summarizer
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Write or paste markdown notes on the left and extract key takeaways on
          the right.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Markdown Editor */}
        <form
          onSubmit={(e) => void handleSummarize(e)}
          className="flex flex-col rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5"
        >
          <label
            htmlFor="notes-editor"
            className="text-[13px] font-medium text-[var(--text-primary)]"
          >
            Markdown Notes
          </label>
          <textarea
            id="notes-editor"
            rows={12}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="# Lecture Notes&#10;- Agents use tools to fetch real data&#10;- Checkpointers store thread_id state..."
            disabled={loading}
            className="thin-scrollbar mt-2 flex-1 resize-y rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3.5 font-mono text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={loading || !notes.trim()}
              className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
            >
              {loading ? "Summarizing..." : "Summarize"}
            </button>
          </div>
        </form>

        {/* Right: Generated Summary */}
        <div>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <SkeletonLines count={5} />
            </div>
          ) : summary ? (
            <div className="space-y-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Summary
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateFlashcards}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.5} />
                    <span>Create flashcards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.5} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <ul className="list-disc space-y-2 pl-5 text-[14px] text-[var(--text-primary)]">
                {summary.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>

              {keyTerms.length > 0 && (
                <div className="border-t border-[var(--border-hairline)] pt-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    Key Terms
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {keyTerms.map((term, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-[var(--bg-sidebar)] px-2.5 py-0.5 text-[12px] text-[var(--text-secondary)] border border-[var(--border-hairline)]"
                      >
                        {term.slice(0, 32)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No summary generated"
              description="Paste your notes on the left and click Summarize to extract bullet points and key terms."
            />
          )}
        </div>
      </div>
    </div>
  );
}
