"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, RotateCcw, XCircle } from "lucide-react";
import { useStudentStore } from "@/lib/store";
import type { Quiz, QuizDifficulty } from "@/types";

export function QuizCard({
  quiz,
  difficulty,
  timerSeconds,
  onRetryWeakTopics,
  onNewQuiz,
}: {
  quiz: Quiz;
  difficulty: QuizDifficulty;
  timerSeconds?: number;
  onRetryWeakTopics?: (weakTopic: string) => void;
  onNewQuiz?: () => void;
}) {
  const addQuizAttempt = useStudentStore((s) => s.addQuizAttempt);

  const [startedAt] = useState(() => new Date().toISOString());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(timerSeconds ?? 0);

  const total = quiz.questions.length;
  const currentQ = quiz.questions[currentIdx];
  const selectedOption = answers[currentIdx];
  const isAnswered = selectedOption !== undefined;

  const finishQuiz = useCallback(
    (finalAnswers: Record<number, number>) => {
      const score = quiz.questions.reduce(
        (sum, q, idx) => sum + (finalAnswers[idx] === q.answer_index ? 1 : 0),
        0
      );
      const finishedAt = new Date().toISOString();
      const durationSec = Math.max(
        1,
        Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000)
      );
      addQuizAttempt({
        topic: quiz.topic,
        difficulty,
        startedAt,
        finishedAt,
        score,
        total,
        durationSec,
        questions: quiz.questions.map((q, idx) => ({
          question: q.question,
          options: q.options,
          correctIndex: q.answer_index,
          chosenIndex: finalAnswers[idx] ?? null,
          explanation: q.explanation,
          topicTag: q.topic_tag ?? "general",
        })),
      });
      setFinished(true);
    },
    [addQuizAttempt, difficulty, quiz, startedAt, total]
  );

  useEffect(() => {
    if (!timerSeconds || finished) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          finishQuiz(answers);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [answers, finishQuiz, finished, timerSeconds]);

  const selectOption = useCallback(
    (optIdx: number) => {
      if (answers[currentIdx] !== undefined) return;
      setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }));
    },
    [answers, currentIdx]
  );

  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < (currentQ?.options.length ?? 0)) selectOption(idx);
      } else if (e.key === "Enter" && isAnswered) {
        if (currentIdx + 1 < total) setCurrentIdx((prev) => prev + 1);
        else finishQuiz(answers);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answers, currentIdx, currentQ, finishQuiz, finished, isAnswered, selectOption, total]);

  const score = quiz.questions.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.answer_index ? 1 : 0),
    0
  );
  const wrongQuestions = quiz.questions.filter(
    (q, idx) => answers[idx] !== q.answer_index
  );

  if (finished) {
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (percent / 100) * circumference;

    return (
      <div className="space-y-6 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6">
        <div className="flex flex-col items-center text-center">
          <svg width="92" height="92" viewBox="0 0 92 92" aria-label={`Score ${percent}%`}>
            <circle cx="46" cy="46" r={radius} fill="none" stroke="#F4F4F5" strokeWidth="7" />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="#2563EB"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 46 46)"
            />
            <text
              x="46"
              y="51"
              textAnchor="middle"
              className="tabular-nums fill-[#09090B] text-[16px] font-semibold"
            >
              {percent}%
            </text>
          </svg>

          <h2 className="mt-3 text-[20px] font-semibold text-[var(--text-primary)]">
            {quiz.topic} Complete
          </h2>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Scored <span className="tabular-nums font-semibold text-[var(--text-primary)]">{score}</span> of{" "}
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">{total}</span>
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setCurrentIdx(0);
                setFinished(false);
                if (timerSeconds) setSecondsLeft(timerSeconds);
              }}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
              <span>Retry</span>
            </button>
            {onNewQuiz && (
              <button
                type="button"
                onClick={onNewQuiz}
                className="rounded-[8px] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                New setup
              </button>
            )}
            {wrongQuestions.length > 0 && onRetryWeakTopics && (
              <button
                type="button"
                onClick={() =>
                  onRetryWeakTopics(
                    `${quiz.topic}: ${wrongQuestions
                      .map((q) => q.topic_tag || q.question)
                      .slice(0, 3)
                      .join(", ")}`
                  )
                }
                className="rounded-[8px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white hover:opacity-90"
              >
                Retry weak topics
              </button>
            )}
          </div>
        </div>

        {wrongQuestions.length > 0 && (
          <div className="border-t border-[var(--border-hairline)] pt-5">
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Missed questions ({wrongQuestions.length})
            </h3>
            <ul className="mt-3 divide-y divide-[var(--border-hairline)]">
              {wrongQuestions.map((q, i) => (
                <li key={i} className="py-3 first:pt-1 last:pb-0">
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">
                    {q.question}
                  </div>
                  <div className="mt-1 text-[12px] text-[var(--success)]">
                    Answer: {q.options[q.answer_index]}
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                    {q.explanation}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const progress = total > 0 ? ((currentIdx + 1) / total) * 100 : 0;

  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6">
      <div className="mb-3 flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
        <span className="font-medium text-[var(--text-primary)]">{quiz.topic}</span>
        <div className="flex items-center gap-3">
          {timerSeconds ? (
            <span className="tabular-nums inline-flex items-center gap-1 text-[var(--text-primary)]">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          ) : null}
          <span className="tabular-nums">
            Question {currentIdx + 1} of {total} &middot; Keys 1-4
          </span>
        </div>
      </div>

      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
        {currentQ.question}
      </h2>

      <div role="radiogroup" className="mt-4 space-y-2.5">
        {currentQ.options.map((option, optIdx) => {
          const isChosen = selectedOption === optIdx;
          const isCorrect = currentQ.answer_index === optIdx;
          let stateStyle =
            "border-[var(--border-hairline)] bg-[var(--bg-app)] hover:bg-[var(--bg-hover)]";
          if (isAnswered) {
            if (isCorrect) stateStyle = "border-[var(--success)] bg-[var(--success)]/10";
            else if (isChosen) stateStyle = "border-[var(--error)] bg-[var(--error)]/10";
          }

          return (
            <button
              key={`${currentIdx}-${optIdx}`}
              type="button"
              role="radio"
              aria-checked={isChosen}
              disabled={isAnswered}
              onClick={() => selectOption(optIdx)}
              className={`flex w-full items-center justify-between rounded-[8px] border px-4 py-3 text-left text-[14px] text-[var(--text-primary)] transition-colors duration-150 ${stateStyle}`}
            >
              <span className="flex items-center gap-3">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[11px] font-medium text-[var(--text-secondary)]">
                  {optIdx + 1}
                </span>
                <span>{option}</span>
              </span>
              {isAnswered && isCorrect && (
                <CheckCircle2 className="h-4 w-4 text-[var(--success)]" strokeWidth={1.5} />
              )}
              {isAnswered && isChosen && !isCorrect && (
                <XCircle className="h-4 w-4 text-[var(--error)]" strokeWidth={1.5} />
              )}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="mt-4 rounded-[8px] bg-[var(--bg-sidebar)] p-3.5 text-[13px] text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">
            {selectedOption === currentQ.answer_index ? "Correct: " : "Incorrect: "}
          </span>
          {currentQ.explanation}
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          disabled={!isAnswered}
          onClick={() => {
            if (currentIdx + 1 < total) setCurrentIdx((prev) => prev + 1);
            else finishQuiz(answers);
          }}
          className="rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-40"
        >
          {currentIdx + 1 < total ? "Next question" : "See results"}
        </button>
      </div>
    </div>
  );
}
