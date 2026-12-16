"use client";

import { useState } from "react";
import { format } from "date-fns";
import { HelpCircle, Loader2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { QuizCard } from "@/components/QuizCard";
import { generateQuiz } from "@/lib/api";
import { useStudentStore } from "@/lib/store";
import type { Quiz, QuizDifficulty } from "@/types";

const DIFFICULTIES: QuizDifficulty[] = ["Beginner", "Intermediate", "Advanced"];

export default function QuizPage() {
  const notes = useStudentStore((s) => s.notes);
  const quizAttempts = useStudentStore((s) => s.quizAttempts);

  const [sourceMode, setSourceMode] = useState<"topic" | "note" | "weak">("topic");
  const [topic, setTopic] = useState("LangChain");
  const [selectedNoteId, setSelectedNoteId] = useState(notes[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("Beginner");
  const [count, setCount] = useState(5);
  const [timed, setTimed] = useState(false);

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [error, setError] = useState<string | null>(null);

  const runGenerate = async (overrideCount?: number, overrideTopic?: string) => {
    const targetCount = overrideCount ?? count;
    const selectedNote = notes.find((n) => n.id === selectedNoteId);

    setLoading(true);
    setError(null);
    setProgressMsg(`Generating ${targetCount} questions in batches...`);

    const attemptCall = () =>
      generateQuiz({
        topic: overrideTopic ?? (sourceMode === "topic" ? topic : ""),
        noteText: sourceMode === "note" ? selectedNote?.contentMd : "",
        useWeakTopics: sourceMode === "weak",
        difficulty,
        count: targetCount,
      });

    try {
      const res = await attemptCall();
      setQuiz(res);
    } catch {
      // Auto-retry once on failure
      setProgressMsg("Retrying with fallback strategy...");
      try {
        const retryRes = await attemptCall();
        setQuiz(retryRes);
      } catch {
        setError("We couldn't generate that quiz right now.");
      }
    } finally {
      setLoading(false);
      setProgressMsg("");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Quiz
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Generate focused quizzes from any topic, your notes, or weak areas.
        </p>
      </div>

      {!quiz && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runGenerate();
          }}
          className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5"
        >
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "topic", label: "Topic" },
                { id: "note", label: "From a note" },
                { id: "weak", label: "Weak topics" },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSourceMode(s.id)}
                className={`rounded-[8px] border px-3 py-1.5 text-[12px] font-medium ${
                  sourceMode === s.id
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            {sourceMode === "topic" && (
              <div>
                <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Topic
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            )}

            {sourceMode === "note" && (
              <div>
                <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Select Note
                </label>
                <select
                  value={selectedNoteId}
                  onChange={(e) => setSelectedNoteId(e.target.value)}
                  className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px]"
                >
                  {notes.length === 0 ? (
                    <option value="">No saved notes yet</option>
                  ) : (
                    notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            {sourceMode === "weak" && (
              <div className="text-[13px] text-[var(--text-secondary)]">
                Targets topics where your accuracy is below 70%.
              </div>
            )}

            <div>
              <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                Difficulty
              </span>
              <div className="mt-1.5 inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-0.5">
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium ${
                      difficulty === lvl
                        ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                Questions
              </label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px]"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={15}>15</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading || (sourceMode === "note" && !selectedNoteId)}
              className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {loading ? "Generating..." : "Start quiz"}
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={timed}
              onChange={(e) => setTimed(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[var(--accent)]"
            />
            <span>Enable 60s per question timer</span>
          </label>
        </form>
      )}

      {loading && (
        <div className="flex items-center gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5 text-[13px] text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" strokeWidth={1.5} />
          <span>{progressMsg}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
        >
          <span>{error}</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void runGenerate()}
              className="font-medium text-[var(--accent)] hover:underline"
            >
              Retry
            </button>
            {count > 3 && (
              <button
                type="button"
                onClick={() => {
                  setCount(3);
                  void runGenerate(3);
                }}
                className="font-medium text-[var(--text-primary)] hover:underline"
              >
                Try fewer questions (3)
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && quiz ? (
        <QuizCard
          quiz={quiz}
          difficulty={difficulty}
          timerSeconds={timed ? count * 60 : undefined}
          onNewQuiz={() => setQuiz(null)}
          onRetryWeakTopics={(weakPrompt) => {
            setQuiz(null);
            void runGenerate(5, weakPrompt);
          }}
        />
      ) : !loading && !error ? (
        <EmptyState
          icon={HelpCircle}
          title="Ready for focus mode"
          description="Select a source, difficulty, and question count above to begin."
        />
      ) : null}

      {/* Full Quiz History Table */}
      <section className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
        <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
          Quiz History
        </h2>
        {quizAttempts.length === 0 ? (
          <p className="text-[13px] text-[var(--text-muted)]">
            No completed quizzes yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[12px] border border-[var(--border-hairline)]">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[12px] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Topic</th>
                  <th className="px-4 py-2.5 font-medium">Difficulty</th>
                  <th className="px-4 py-2.5 font-medium">Score</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {quizAttempts.map((a) => {
                  const pct = Math.round((a.score / Math.max(a.total, 1)) * 100);
                  return (
                    <tr key={a.id} className="hover:bg-[var(--bg-hover)]/50">
                      <td className="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                        {a.topic}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        {a.difficulty}
                      </td>
                      <td className="tabular-nums px-4 py-2.5 text-[var(--text-primary)]">
                        {a.score}/{a.total} ({pct}%)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">
                        {format(new Date(a.finishedAt), "MMM d, yyyy")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
