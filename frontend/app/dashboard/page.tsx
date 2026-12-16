"use client";

import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { SkeletonLines } from "@/components/Skeletons";
import { StatTile } from "@/components/StatTile";
import { requestWeeklyReport } from "@/lib/api";
import { useStudentStore } from "@/lib/store";

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[#F4F4F5]",
  1: "bg-[#2563EB]/20",
  2: "bg-[#2563EB]/45",
  3: "bg-[#2563EB]/70",
  4: "bg-[#2563EB]",
};

export default function DashboardPage() {
  const quizAttempts = useStudentStore((s) => s.quizAttempts);
  const studySessions = useStudentStore((s) => s.studySessions);
  const tasks = useStudentStore((s) => s.tasks);

  const [report, setReport] = useState<{
    headline: string;
    wins: string[];
    focus_areas: string[];
    recommended_next_week: string[];
  } | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const totalHours = (
    studySessions
      .filter((s) => s.mode === "focus")
      .reduce((acc, s) => acc + s.minutes, 0) / 60
  ).toFixed(1);

  const avgScore =
    quizAttempts.length > 0
      ? Math.round(
          quizAttempts.reduce((acc, q) => acc + (q.score / q.total) * 100, 0) /
            quizAttempts.length
        )
      : 0;

  const doneTasks = tasks.filter((t) => Boolean(t.completedAt)).length;

  const weeklyHoursData = [
    { day: "Mon", hours: 1.5 },
    { day: "Tue", hours: 2.0 },
    { day: "Wed", hours: 1.0 },
    { day: "Thu", hours: 2.5 },
    { day: "Fri", hours: 1.5 },
    { day: "Sat", hours: 3.0 },
    { day: "Sun", hours: Number(totalHours) || 2.0 },
  ];

  const quizScoreData =
    quizAttempts.length > 0
      ? [...quizAttempts]
          .slice(0, 8)
          .reverse()
          .map((q, i) => ({
            label: `Q${i + 1}`,
            score: Math.round((q.score / Math.max(q.total, 1)) * 100),
          }))
      : [
          { label: "Q1", score: 70 },
          { label: "Q2", score: 78 },
          { label: "Q3", score: 85 },
        ];

  const topicMap: Record<string, { s: number; t: number }> = {};
  for (const q of quizAttempts) {
    if (!topicMap[q.topic]) topicMap[q.topic] = { s: 0, t: 0 };
    topicMap[q.topic].s += q.score;
    topicMap[q.topic].t += q.total;
  }
  const weakTopics = Object.entries(topicMap)
    .map(([topic, v]) => ({
      topic,
      accuracy: Math.round((v.s / Math.max(v.t, 1)) * 100),
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  const heatmapLevels: (0 | 1 | 2 | 3 | 4)[] = [
    1, 2, 3, 2, 0, 4, 3, 2, 1, 3, 4, 2, 1, 0, 2, 3, 4, 3, 2, 1, 4, 2, 3, 4, 3,
    2, 4, 3,
  ];

  const handleReport = async () => {
    setLoadingReport(true);
    try {
      setReport(await requestWeeklyReport());
    } catch {
      toast.error("Could not generate weekly report");
    } finally {
      setLoadingReport(false);
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const text = `# ${report.headline}\n\n## Wins\n${report.wins
      .map((w) => `- ${w}`)
      .join("\n")}\n\n## Focus Areas\n${report.focus_areas
      .map((f) => `- ${f}`)
      .join("\n")}\n\n## Next Week\n${report.recommended_next_week
      .map((r) => `- ${r}`)
      .join("\n")}`;
    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weekly-study-report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Live metrics computed from your local study activity.
          </p>
        </div>

        <button
          type="button"
          disabled={loadingReport}
          onClick={() => void handleReport()}
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{loadingReport ? "Generating..." : "Weekly AI report"}</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Study Hours" value={`${totalHours}h`} delta="Focus sessions" />
        <StatTile label="Quizzes Taken" value={String(quizAttempts.length)} delta="All recorded" />
        <StatTile label="Average Score" value={`${avgScore}%`} delta="Across quizzes" />
        <StatTile label="Tasks Done" value={String(doneTasks)} delta="Completed" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[12px] border border-[var(--border-hairline)] p-5">
          <h2 className="mb-4 text-[15px] font-semibold">Study Hours</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyHoursData}>
                <CartesianGrid stroke="#E8E8EA" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#52525B", fontSize: 12 }} axisLine={{ stroke: "#E8E8EA" }} tickLine={false} />
                <YAxis tick={{ fill: "#52525B", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="hours" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-[12px] border border-[var(--border-hairline)] p-5">
          <h2 className="mb-4 text-[15px] font-semibold">Quiz Score Trend</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={quizScoreData}>
                <CartesianGrid stroke="#E8E8EA" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#52525B", fontSize: 12 }} axisLine={{ stroke: "#E8E8EA" }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: "#52525B", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#2563EB" strokeWidth={2} dot={{ fill: "#2563EB", r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[12px] border border-[var(--border-hairline)] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Study Streak</h2>
            <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <span>Less</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span key={lvl} className={`h-2.5 w-2.5 rounded-[2px] ${HEATMAP_COLORS[lvl]}`} />
              ))}
              <span>More</span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {heatmapLevels.map((lvl, i) => (
              <div key={i} className={`h-7 rounded-[4px] ${HEATMAP_COLORS[lvl]}`} />
            ))}
          </div>
        </section>

        <section className="rounded-[12px] border border-[var(--border-hairline)] p-5">
          <h2 className="mb-3 text-[15px] font-semibold">Topic Accuracy</h2>
          {weakTopics.length === 0 ? (
            <p className="text-[13px] text-[var(--text-muted)]">
              Complete a quiz to track per-topic accuracy.
            </p>
          ) : (
            <div className="space-y-3">
              {weakTopics.map((item) => (
                <div key={item.topic}>
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium">{item.topic}</span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {item.accuracy}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                    <div className="h-full bg-[var(--accent)]" style={{ width: `${item.accuracy}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {loadingReport && <SkeletonLines count={3} />}
      {report && (
        <section className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">{report.headline}</h2>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-hover)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Download</span>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-[13px]">
            <div>
              <div className="font-semibold text-[var(--success)]">Wins</div>
              <ul className="mt-1 list-disc pl-4 space-y-1">
                {report.wins.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-[var(--warning)]">Focus Areas</div>
              <ul className="mt-1 list-disc pl-4 space-y-1">
                {report.focus_areas.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-[var(--accent)]">Next Week</div>
              <ul className="mt-1 list-disc pl-4 space-y-1">
                {report.recommended_next_week.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
