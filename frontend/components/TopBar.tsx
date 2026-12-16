"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Check, ChevronDown, Menu, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useStudentStore } from "@/lib/store";
import type { ModelProvider } from "@/types";

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/chat": "Chat",
  "/notes": "Notes",
  "/quiz": "Quiz",
  "/flashcards": "Flashcards",
  "/tasks": "Tasks",
  "/planner": "Planner",
  "/focus": "Focus",
  "/memory": "Memory",
  "/activity": "Activity",
  "/dashboard": "Dashboard",
  "/homework": "Homework",
  "/writing": "Writing",
  "/settings": "Settings",
};

const PROVIDERS: ModelProvider[] = ["Groq", "OpenAI", "Anthropic", "Google"];

export function TopBar({
  onOpenMobileMenu,
  onOpenCommandPalette,
}: {
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}) {
  const pathname = usePathname();
  const provider = useStudentStore((s) => s.settings.provider);
  const updateSettings = useStudentStore((s) => s.updateSettings);
  const chats = useStudentStore((s) => s.chats);
  const activeChatId = useStudentStore((s) => s.activeChatId);
  const flashcards = useStudentStore((s) => s.flashcards);
  const tasks = useStudentStore((s) => s.tasks);
  const exams = useStudentStore((s) => s.profile.exams);

  const [modelOpen, setModelOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const modelRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => setNowMs(Date.now()));
    const onPointerDown = (e: MouseEvent) => {
      if (modelRef.current && !modelRef.current.contains(e.target as Node)) {
        setModelOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

  const dueCards = nowMs
    ? flashcards.filter((f) => Date.parse(f.dueAt) <= nowMs).length
    : 0;
  const openTasksCount = tasks.filter((t) => !t.completedAt).length;
  const upcomingExamsCount = exams.length;
  const totalAlerts = (dueCards > 0 ? 1 : 0) + (openTasksCount > 0 ? 1 : 0) + (upcomingExamsCount > 0 ? 1 : 0);

  const handleShare = async () => {
    const active = chats.find((c) => c.id === activeChatId);
    if (!active || active.messages.length === 0) {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
      return;
    }
    const md = active.messages
      .map((m) => `**${m.role === "user" ? "You" : "Student Helper"}:**\n${m.content}`)
      .join("\n\n---\n\n");
    await navigator.clipboard.writeText(md);
    toast.success("Chat exported to clipboard");
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-2 text-[14px]">
          <span className="hidden text-[var(--text-muted)] sm:inline">
            Student Helper
          </span>
          <span className="hidden text-[var(--text-muted)] sm:inline">/</span>
          <span className="font-medium text-[var(--text-primary)]">
            {PAGE_TITLES[pathname] ?? "Workspace"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Command palette (Cmd+K)"
          className="hidden h-8 items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-2.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:inline-flex"
        >
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Search</span>
          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-app)] px-1 text-[10px] text-[var(--text-muted)]">
            ⌘K
          </kbd>
        </button>

        <div ref={modelRef} className="relative">
          <button
            type="button"
            onClick={() => setModelOpen((prev) => !prev)}
            aria-expanded={modelOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <span>{provider}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          </button>

          {modelOpen && (
            <div
              role="menu"
              className="absolute right-0 top-10 z-30 w-36 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1 shadow-sm"
            >
              {PROVIDERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    updateSettings({ provider: p });
                    setModelOpen(false);
                    toast.success(`Provider set to ${p}`);
                  }}
                  className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] ${
                    p === provider
                      ? "bg-[var(--bg-selected)] font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <span>{p}</span>
                  {p === provider && (
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
          <span className="hidden sm:inline">Export</span>
        </button>

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Bell className="h-4 w-4" strokeWidth={1.5} />
            {totalAlerts > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-10 z-30 w-64 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3 shadow-sm">
              <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                Study Reminders
              </div>
              <div className="mt-2 divide-y divide-[var(--border-hairline)] text-[12px]">
                <Link
                  href="/flashcards"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-between py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>Flashcards due</span>
                  <span className="tabular-nums font-medium text-[var(--accent)]">
                    {dueCards}
                  </span>
                </Link>
                <Link
                  href="/tasks"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-between py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>Open tasks</span>
                  <span className="tabular-nums font-medium text-[var(--text-primary)]">
                    {openTasksCount}
                  </span>
                </Link>
                <Link
                  href="/planner"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-between py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>Upcoming exams</span>
                  <span className="tabular-nums font-medium text-[var(--text-primary)]">
                    {upcomingExamsCount}
                  </span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
