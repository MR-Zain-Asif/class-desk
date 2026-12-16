"use client";

import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Calendar,
  CheckSquare,
  Clock,
  Download,
  FileText,
  HelpCircle,
  Layers,
  MessageSquare,
  PenTool,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { useStudentStore } from "@/lib/store";

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const chats = useStudentStore((s) => s.chats);
  const notes = useStudentStore((s) => s.notes);
  const tasks = useStudentStore((s) => s.tasks);
  const memories = useStudentStore((s) => s.memories);
  const createChat = useStudentStore((s) => s.createChat);
  const setActiveChat = useStudentStore((s) => s.setActiveChat);
  const exportAllJson = useStudentStore((s) => s.exportAllJson);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#09090B]/25 px-4 pt-[12vh]"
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
              placeholder="Jump to page, search chats, notes, tasks, memories..."
              className="h-11 w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <Command.List className="thin-scrollbar max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-[13px] text-[var(--text-muted)]">
              No matches found.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
            >
              <Command.Item
                onSelect={() => {
                  createChat();
                  go("/chat");
                }}
                className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
              >
                <Plus className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>Start new chat</span>
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  const json = exportAllJson();
                  const blob = new Blob([json], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "student-helper-backup.json";
                  a.click();
                  URL.revokeObjectURL(url);
                  toast.success("Backup exported");
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
              >
                <Download className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                <span>Export JSON backup</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Pages"
              className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
            >
              {[
                { href: "/chat", label: "Chat", icon: MessageSquare },
                { href: "/notes", label: "Notes", icon: FileText },
                { href: "/quiz", label: "Quiz", icon: HelpCircle },
                { href: "/flashcards", label: "Flashcards", icon: Layers },
                { href: "/tasks", label: "Tasks", icon: CheckSquare },
                { href: "/planner", label: "Planner", icon: Calendar },
                { href: "/focus", label: "Focus Timer", icon: Clock },
                { href: "/memory", label: "Memory", icon: Brain },
                { href: "/activity", label: "Activity Timeline", icon: Activity },
                { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
                { href: "/homework", label: "Homework Helper", icon: BookOpen },
                { href: "/writing", label: "Writing Feedback", icon: PenTool },
                { href: "/settings", label: "Settings", icon: Settings },
              ].map((page) => {
                const Icon = page.icon;
                return (
                  <Command.Item
                    key={page.href}
                    onSelect={() => go(page.href)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
                    <span>{page.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            {chats.length > 0 && (
              <Command.Group
                heading="Chats"
                className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {chats.slice(0, 6).map((c) => (
                  <Command.Item
                    key={c.id}
                    value={`chat ${c.title}`}
                    onSelect={() => {
                      setActiveChat(c.id);
                      go("/chat");
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span className="truncate">{c.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {notes.length > 0 && (
              <Command.Group
                heading="Notes"
                className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {notes.slice(0, 5).map((n) => (
                  <Command.Item
                    key={n.id}
                    value={`note ${n.title}`}
                    onSelect={() => go("/notes")}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <FileText className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span className="truncate">{n.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {tasks.length > 0 && (
              <Command.Group
                heading="Tasks"
                className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {tasks.slice(0, 5).map((t) => (
                  <Command.Item
                    key={t.id}
                    value={`task ${t.title}`}
                    onSelect={() => go("/tasks")}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span className="truncate">{t.title}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {memories.length > 0 && (
              <Command.Group
                heading="Memories"
                className="mt-2 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {memories.slice(0, 5).map((m) => (
                  <Command.Item
                    key={m.id}
                    value={`memory ${m.text}`}
                    onSelect={() => go("/memory")}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-selected)]"
                  >
                    <Brain className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    <span className="truncate">{m.text}</span>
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
