"use client";

import { useEffect, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, HelpCircle } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { FlashCard } from "@/components/FlashCard";
import { QuizCard } from "@/components/QuizCard";
import { SkeletonCard } from "@/components/Skeletons";
import { fetchGlossary, generateQuiz } from "@/lib/api";
import type { GlossaryItem, Quiz, QuizDifficulty } from "@/types";

const DIFFICULTIES: QuizDifficulty[] = ["Beginner", "Intermediate", "Advanced"];

export default function QuizPage() {
  const [tab, setTab] = useState<"quiz" | "flashcards">("quiz");

  const [topic, setTopic] = useState("LangChain");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("Beginner");
  const [count, setCount] = useState(3);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const [terms, setTerms] = useState<GlossaryItem[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchGlossary()
      .then((data) => {
        if (active) {
          setTerms(data);
          setCardsError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setCardsError(
            err instanceof Error ? err.message : "Failed to load flashcards."
          );
        }
      })
      .finally(() => {
        if (active) setCardsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const startQuiz = async (customTopic?: string) => {
    const target = (customTopic ?? topic).trim();
    if (!target || quizLoading) return;

    setQuizLoading(true);
    setQuizError(null);
    try {
      const result = await generateQuiz(`${target} (${difficulty})`, count);
      setQuiz(result);
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : "Could not generate quiz."
      );
    } finally {
      setQuizLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Quiz &amp; Flashcards
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Focus-mode practice questions and flip-card glossary review.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Study mode"
          className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1"
        >
          {(["quiz", "flashcards"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={tab === mode}
              onClick={() => setTab(mode)}
              className={`rounded-[6px] px-3 py-1.5 text-[13px] font-medium capitalize transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                tab === mode
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {tab === "quiz" ? (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void startQuiz();
            }}
            className="grid gap-4 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
          >
            <div>
              <label
                htmlFor="quiz-topic"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Topic
              </label>
              <input
                id="quiz-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. LangChain, RAG"
                disabled={quizLoading}
                className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
              />
            </div>

            <div>
              <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                Difficulty
              </span>
              <div
                role="group"
                aria-label="Quiz difficulty"
                className="mt-1.5 inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-0.5"
              >
                {DIFFICULTIES.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={difficulty === lvl}
                    onClick={() => setDifficulty(lvl)}
                    className={`rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                      difficulty === lvl
                        ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="quiz-count"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                Questions
              </label>
              <select
                id="quiz-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                disabled={quizLoading}
                className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={quizLoading || !topic.trim()}
              className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
            >
              {quizLoading ? "Generating..." : "Start quiz"}
            </button>
          </form>

          {quizError && (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
            >
              {quizError}
            </div>
          )}

          {quizLoading ? (
            <SkeletonCard />
          ) : quiz ? (
            <QuizCard
              quiz={quiz}
              onRetryWeakTopics={(weakPrompt) => void startQuiz(weakPrompt)}
            />
          ) : (
            <EmptyState
              icon={HelpCircle}
              title="Ready to practice?"
              description="Choose a topic, difficulty, and question count above to launch focus mode."
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {cardsLoading ? (
            <SkeletonCard />
          ) : cardsError ? (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
            >
              {cardsError}
            </div>
          ) : terms.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No flashcards yet"
              description="Glossary terms and cards created from Notes will appear here."
            />
          ) : (
            <>
              <FlashCard
                key={terms[cardIdx].term}
                item={terms[cardIdx]}
                onMark={() => setCardIdx((prev) => (prev + 1) % terms.length)}
              />
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setCardIdx((prev) => (prev - 1 + terms.length) % terms.length)
                  }
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                  <span>Previous</span>
                </button>
                <span className="tabular-nums text-[12px] text-[var(--text-muted)]">
                  Card {cardIdx + 1} of {terms.length}
                </span>
                <button
                  type="button"
                  onClick={() => setCardIdx((prev) => (prev + 1) % terms.length)}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
