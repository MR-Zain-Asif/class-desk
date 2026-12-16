import Link from "next/link";
import { ArrowRight, CalendarClock, HelpCircle, MessageSquare } from "lucide-react";

const FEATURE_ROWS = [
  {
    icon: MessageSquare,
    title: "Tool-backed study chat",
    description:
      "Answers stream token-by-token and look up real class timings, glossary definitions, and study hours.",
  },
  {
    icon: CalendarClock,
    title: "Structured study timelines",
    description:
      "Turn any list of topics and target hours into an actionable timeline you can save straight to tasks.",
  },
  {
    icon: HelpCircle,
    title: "Focused quizzes & flashcards",
    description:
      "Practice one question at a time with keyboard shortcuts 1-4, instant explanations, and flip-card review.",
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-14 py-6 sm:py-10">
      {/* Hero */}
      <section className="max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          <span>AI Study Workspace</span>
        </div>
        <h1 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--text-primary)]">
          The calm workspace for focused studying.
        </h1>
        <p className="mt-3 text-[14px] text-[var(--text-secondary)]">
          Student Helper brings together an AI tutor, class schedule, study
          planner, practice quizzes, and deadline tracker in one minimal interface.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          >
            <span>Open Chat</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <Link
            href="/plan"
            className="inline-flex items-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 py-2 text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Build a study plan
          </Link>
        </div>
      </section>

      {/* Product UI mock preview (flat solid colors, no gradients) */}
      <section
        aria-label="Product preview"
        className="overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]"
      >
        <div className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
          <span className="ml-2 text-[12px] text-[var(--text-muted)]">
            student-helper / chat
          </span>
        </div>

        <div className="grid gap-6 p-6 md:grid-cols-[140px_1fr_220px]">
          <div className="hidden space-y-1 border-r border-[var(--border-hairline)] pr-4 text-[12px] md:block">
            <div className="rounded-[6px] bg-[var(--bg-selected)] px-2 py-1 font-medium text-[var(--text-primary)]">
              Chat
            </div>
            <div className="px-2 py-1 text-[var(--text-secondary)]">Study Plan</div>
            <div className="px-2 py-1 text-[var(--text-secondary)]">Quiz</div>
            <div className="px-2 py-1 text-[var(--text-secondary)]">Tasks</div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-end">
              <div className="rounded-[12px] bg-[#F4F4F5] px-3.5 py-2 text-[13px] text-[var(--text-primary)]">
                When is the LangChain class?
              </div>
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Used course_schedule
              </span>
              <p className="text-[13px] text-[var(--text-primary)]">
                Your <span className="font-semibold">LangChain</span> class is on{" "}
                <span className="font-semibold">Saturday, 3:00 - 6:00 PM</span>.
              </p>
            </div>
          </div>

          <div className="hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 md:block">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              My Schedule
            </div>
            <div className="mt-2 divide-y divide-[var(--border-hairline)] text-[12px]">
              <div className="py-2">
                <div className="font-medium text-[var(--text-primary)]">LangChain</div>
                <div className="text-[var(--text-secondary)]">Sat, 3-6 PM</div>
              </div>
              <div className="py-2">
                <div className="font-medium text-[var(--text-primary)]">RAG &amp; Vectors</div>
                <div className="text-[var(--text-secondary)]">Thu, 6-8 PM</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Feature rows */}
      <section aria-label="Core capabilities" className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {FEATURE_ROWS.map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.title}
              className="grid gap-2 py-5 sm:grid-cols-[240px_1fr] sm:items-center"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.5} />
                <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {row.title}
                </h2>
              </div>
              <p className="text-[14px] text-[var(--text-secondary)]">
                {row.description}
              </p>
            </div>
          );
        })}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 text-[12px] text-[var(--text-muted)]">
        <span>Student Helper &middot; Built for students</span>
        <div className="flex items-center gap-4">
          <Link href="/chat" className="hover:text-[var(--text-primary)]">
            Chat
          </Link>
          <Link href="/plan" className="hover:text-[var(--text-primary)]">
            Study Plan
          </Link>
          <Link href="/settings" className="hover:text-[var(--text-primary)]">
            Settings
          </Link>
        </div>
      </footer>
    </div>
  );
}
