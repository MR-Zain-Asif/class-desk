"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useStudentStore } from "@/lib/store";

const FOCUS_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;

export default function FocusPage() {
  const studySessions = useStudentStore((s) => s.studySessions);
  const logStudySession = useStudentStore((s) => s.logStudySession);

  const [subject, setSubject] = useState("LangChain");
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SEC);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          logStudySession(subject, mode === "focus" ? 25 : 5, mode);
          toast.success(`Logged ${mode} session!`);
          const next = mode === "focus" ? "break" : "focus";
          setMode(next);
          return next === "focus" ? FOCUS_SEC : BREAK_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [logStudySession, mode, running, subject]);

  const totalSec = mode === "focus" ? FOCUS_SEC : BREAK_SEC;
  const pct = Math.round(((totalSec - secondsLeft) / totalSec) * 100);
  const radius = 64;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Focus Timer
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Pomodoro sessions automatically log to your activity timeline.
        </p>
      </div>

      <div className="flex flex-col items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-8">
        <div className="flex gap-2">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px]"
          >
            <option value="LangChain">LangChain</option>
            <option value="RAG & Vector DBs">RAG &amp; Vector DBs</option>
            <option value="Python Basics">Python Basics</option>
            <option value="General Study">General Study</option>
          </select>

          <div className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-0.5">
            {(["focus", "break"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setRunning(false);
                  setMode(m);
                  setSecondsLeft(m === "focus" ? FOCUS_SEC : BREAK_SEC);
                }}
                className={`rounded-[6px] px-3 py-1 text-[12px] font-medium capitalize ${
                  mode === m
                    ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <svg width="160" height="160" viewBox="0 0 160 160" className="my-6">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#F4F4F5" strokeWidth="8" />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform="rotate(-90 80 80)"
          />
          <text
            x="80"
            y="87"
            textAnchor="middle"
            className="tabular-nums fill-[#09090B] text-[24px] font-semibold"
          >
            {mins}:{secs}
          </text>
        </svg>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--accent)] px-5 py-2 text-[14px] font-medium text-white hover:opacity-90"
          >
            {running ? (
              <>
                <Pause className="h-4 w-4" strokeWidth={1.5} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" strokeWidth={1.5} />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(mode === "focus" ? FOCUS_SEC : BREAK_SEC);
            }}
            aria-label="Reset"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] hover:bg-[var(--bg-hover)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
          Recent Sessions ({studySessions.length})
        </h2>
        <ul className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] px-4">
          {studySessions.slice(0, 8).map((s) => (
            <li key={s.id} className="flex justify-between py-2.5 text-[13px]">
              <span>
                {s.subject} ({s.mode})
              </span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {s.minutes}m
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
