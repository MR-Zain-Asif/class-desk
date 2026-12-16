"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

export function PomodoroTimer() {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const nextMode = mode === "focus" ? "break" : "focus";
          setMode(nextMode);
          return nextMode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const switchMode = (next: "focus" | "break") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === "focus" ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  return (
    <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[var(--text-primary)]">
          Study Timer
        </span>
        <div className="inline-flex rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => switchMode("focus")}
            className={`rounded-[4px] px-2 py-0.5 font-medium ${
              mode === "focus"
                ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Focus
          </button>
          <button
            type="button"
            onClick={() => switchMode("break")}
            className={`rounded-[4px] px-2 py-0.5 font-medium ${
              mode === "break"
                ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Break
          </button>
        </div>
      </div>

      <div className="tabular-nums my-3 text-center text-[28px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
        {mins}:{secs}
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {running ? (
            <>
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Start</span>
            </>
          )}
        </button>
        <button
          type="button"
          aria-label="Reset timer"
          onClick={() => switchMode(mode)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
