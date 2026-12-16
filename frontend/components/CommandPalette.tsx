"use client";

import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  FileText,
  HelpCircle,
  MessageSquare,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { THREAD_STORAGE_KEY } from "@/lib/api";
import type { ChatThread } from "@/types";

export function CommandPalette({
  open,
  onClose,
  threads,
  onNewChat,
}: {
  open: boolean;
  onClose: () => void;
  threads: ChatThread[];
  onNewChat: () => void;
}) {
  const router = useRouter();

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const openThread = (id: string) => {
    try {
      window.localStorage.setItem(THREAD_STORAGE_KEY, id);
    } catch {
      // Ignore storage error
    }
    window.dispatchEvent(
      new CustomEvent("student-helper:select-thread", { detail: { id } })
    );
    onClose();
    router.push("/chat");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#09090B]/25 px-4 pt-[15vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] shadow-sm"
      >
        <Command className="w-full">
          <div className="flex items-center border-b border-[var(--border-hairline)] px-3">
            <Search className="mr-2 h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            <Command.Input
              autoFocus
              placeholder="Jump to page, search chats, or run an action..."
              className="h-11 w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <Command.List className="thin-scrollbar max-h-72 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-[13px] text-[var(--text-muted)]">
              No results found.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
            >
              <Command.Item
                onSelect={() => {
                  onClose();
                  onNewChat();
                }}
                className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
              >
                <Plus className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>Start new chat</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Pages"
              className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
            >
              {[
                { href: "/chat", label: "Chat", icon: MessageSquare },
                { href: "/plan", label: "Study Plan", icon: CalendarClock },
                { href: "/quiz", label: "Quiz & Flashcards", icon: HelpCircle },
                { href: "/notes", label: "Notes Summarizer", icon: FileText },
                { href: "/tasks", label: "Tasks & Deadlines", icon: CheckSquare },
                { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
                { href: "/settings", label: "Settings", icon: Settings },
              ].map((page) => {
                const Icon = page.icon;
                return (
                  <Command.Item
                    key={page.href}
                    onSelect={() => go(page.href)}
                    className="mt-0.5 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                    <span>{page.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            {threads.length > 0 && (
              <Command.Group
                heading="Recent Chats"
                className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {threads.slice(0, 6).map((t) => (
                  <Command.Item
                    key={t.id}
                    onSelect={() => openThread(t.id)}
                    className="mt-0.5 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <MessageSquare className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span className="truncate">{t.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
