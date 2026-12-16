"use client";

import { useCallback, useEffect, useState } from "react";
import { Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { useStudentStore } from "@/lib/store";

export default function FlashcardsPage() {
  const flashcards = useStudentStore((s) => s.flashcards);
  const reviewFlashcard = useStudentStore((s) => s.reviewFlashcard);
  const addFlashcards = useStudentStore((s) => s.addFlashcards);

  const [selectedDeck, setSelectedDeck] = useState("All");
  const [flipped, setFlipped] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [deck, setDeck] = useState("AI Fundamentals");

  useEffect(() => {
    void Promise.resolve().then(() => setNowMs(Date.now()));
  }, []);

  const decks = ["All", ...Array.from(new Set(flashcards.map((f) => f.deck)))];
  const dueCards = flashcards.filter((f) => {
    const deckMatch = selectedDeck === "All" || f.deck === selectedDeck;
    const isDue = !nowMs || Date.parse(f.dueAt) <= nowMs;
    return deckMatch && isDue;
  });

  const current = dueCards[0];

  const handleReview = useCallback(
    (quality: 1 | 2 | 3 | 4) => {
      if (!current) return;
      reviewFlashcard(current.id, quality);
      setFlipped(false);
      setNowMs(Date.now());
    },
    [current, reviewFlashcard]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((p) => !p);
      } else if (["1", "2", "3", "4"].includes(e.key) && flipped) {
        handleReview(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, flipped, handleReview]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Flashcards (SM-2)
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Spaced repetition review. Space to flip, keys 1-4 to rate.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-nums rounded-full bg-[var(--accent-tint)] px-3 py-1 text-[12px] font-medium text-[var(--accent)]">
            {dueCards.length} due
          </span>
          <select
            value={selectedDeck}
            onChange={(e) => {
              setSelectedDeck(e.target.value);
              setFlipped(false);
            }}
            className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px]"
          >
            {decks.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!current ? (
        <EmptyState
          icon={Layers}
          title="All caught up"
          description="No flashcards are due right now. Add new cards below or create them from Notes."
        />
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setFlipped((p) => !p)}
            className="perspective-1000 block h-[220px] w-full rounded-[12px] text-left"
          >
            <div
              className={`transform-style-3d relative h-full w-full transition-transform duration-150 ${
                flipped ? "rotate-y-180" : ""
              }`}
            >
              <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6 text-center">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  {current.deck} &middot; Click or Space to flip
                </span>
                <span className="mt-2 text-[22px] font-semibold text-[var(--text-primary)]">
                  {current.front}
                </span>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-6 text-center">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Answer
                </span>
                <p className="mt-2 max-w-md text-[14px] text-[var(--text-primary)]">
                  {current.back}
                </p>
              </div>
            </div>
          </button>

          {flipped && (
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { q: 1, label: "1. Again" },
                  { q: 2, label: "2. Hard" },
                  { q: 3, label: "3. Good" },
                  { q: 4, label: "4. Easy" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.q}
                  type="button"
                  onClick={() => handleReview(btn.q)}
                  className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick add card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!front.trim() || !back.trim()) return;
          addFlashcards(deck, [{ front, back }]);
          setFront("");
          setBack("");
          setNowMs(Date.now());
          toast.success("Flashcard added");
        }}
        className="grid gap-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-4 sm:grid-cols-[140px_1fr_1fr_auto]"
      >
        <input
          type="text"
          value={deck}
          onChange={(e) => setDeck(e.target.value)}
          placeholder="Deck"
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[13px]"
        />
        <input
          type="text"
          value={front}
          onChange={(e) => setFront(e.target.value)}
          placeholder="Front (term)"
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[13px]"
        />
        <input
          type="text"
          value={back}
          onChange={(e) => setBack(e.target.value)}
          placeholder="Back (definition)"
          className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1.5 text-[13px]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-white"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Add</span>
        </button>
      </form>
    </div>
  );
}
