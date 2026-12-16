"use client";

import { useEffect, useState } from "react";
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
import { SkeletonCard } from "@/components/Skeletons";
import { StatTile } from "@/components/StatTile";
import { fetchDashboardStats } from "@/lib/api";
import type { DashboardStats } from "@/types";

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-[#F4F4F5]",
  1: "bg-[#2563EB]/20",
  2: "bg-[#2563EB]/45",
  3: "bg-[#2563EB]/70",
  4: "bg-[#2563EB]",
};

export default function DashboardPage() {
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => setLoading(true));
    fetchDashboardStats(range)
      .then((data) => {
        if (active) {
          setStats(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Study consistency, quiz performance, and topics needing review.
          </p>
        </div>

        <div
          role="group"
          aria-label="Date range"
          className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1"
        >
          {(["7d", "30d"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={`rounded-[6px] px-3 py-1 text-[12px] font-medium transition-colors duration-150 ${
                range === r
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {r === "7d" ? "Last 7 days" : "Last 30 days"}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
        >
          {error}
        </div>
      )}

      {loading || !stats ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Study Hours"
              value={`${stats.studyHours}h`}
              delta={stats.studyHoursDelta}
            />
            <StatTile
              label="Quizzes Taken"
              value={String(stats.quizzesTaken)}
              delta={stats.quizzesDelta}
            />
            <StatTile
              label="Avg Score"
              value={`${stats.avgScore}%`}
              delta={stats.avgScoreDelta}
            />
            <StatTile
              label="Tasks Done"
              value={String(stats.tasksDone)}
              delta={stats.tasksDoneDelta}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <h2 className="mb-4 text-[15px] font-semibold text-[var(--text-primary)]">
                Study Hours
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.weeklyHours}>
                    <CartesianGrid stroke="#E8E8EA" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: "#52525B", fontSize: 12 }}
                      axisLine={{ stroke: "#E8E8EA" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#52525B", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E8E8EA",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="hours" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <h2 className="mb-4 text-[15px] font-semibold text-[var(--text-primary)]">
                Quiz Score Trend
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.quizScores}>
                    <CartesianGrid stroke="#E8E8EA" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#52525B", fontSize: 12 }}
                      axisLine={{ stroke: "#E8E8EA" }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: "#52525B", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E8E8EA",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#2563EB"
                      strokeWidth={2}
                      dot={{ fill: "#2563EB", r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Streak calendar heatmap (4 flat blue opacity steps) */}
            <section className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                  Study Streak
                </h2>
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <span>Less</span>
                  {([0, 1, 2, 3, 4] as const).map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-2.5 w-2.5 rounded-[2px] ${HEATMAP_COLORS[lvl]}`}
                    />
                  ))}
                  <span>More</span>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {stats.heatmap.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: level ${cell.level}`}
                    className={`h-7 rounded-[4px] ${HEATMAP_COLORS[cell.level]}`}
                  />
                ))}
              </div>
            </section>

            {/* Weak topics */}
            <section className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-5">
              <h2 className="mb-3 text-[15px] font-semibold text-[var(--text-primary)]">
                Topics to Review
              </h2>
              <div className="space-y-4">
                {stats.weakTopics.map((item) => (
                  <div key={item.topic}>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.topic}
                      </span>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        {item.accuracy}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${item.accuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
