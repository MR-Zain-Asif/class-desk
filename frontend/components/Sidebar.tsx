"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Calendar,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  HelpCircle,
  Keyboard,
  Languages,
  Layers,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useStudentStore } from "@/lib/store";
import type { ChatThread } from "@/types";

const NAV_ITEMS = [
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/quiz", label: "Quiz", icon: HelpCircle },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/planner", label: "Planner", icon: Calendar },
  { href: "/focus", label: "Focus", icon: Clock },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/homework", label: "Homework", icon: BookOpen },
  { href: "/writing", label: "Writing", icon: PenTool },
];

function groupThreads(threads: ChatThread[], nowMs: number) {
  if (!nowMs) {
    return threads.length > 0 ? [{ label: "Recent", items: threads }] : [];
  }
  const now = new Date(nowMs);
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const oneDay = 86400000;

  const groups: { label: string; items: ChatThread[] }[] = [
    { label: "Pinned", items: [] },
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Previous 7 days", items: [] },
  ];

  for (const t of threads) {
    if (t.pinned) {
      groups[0].items.push(t);
      continue;
    }
    const ts = new Date(t.updatedAt).getTime();
    if (ts >= startOfToday) groups[1].items.push(t);
    else if (ts >= startOfToday - oneDay) groups[2].items.push(t);
    else groups[3].items.push(t);
  }

  return groups.filter((g) => g.items.length > 0);
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  onOpenCommandPalette,
  onNavigate,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenCommandPalette: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const chats = useStudentStore((s) => s.chats);
  const activeChatId = useStudentStore((s) => s.activeChatId);
  const profile = useStudentStore((s) => s.profile);
  const createChat = useStudentStore((s) => s.createChat);
  const setActiveChat = useStudentStore((s) => s.setActiveChat);
  const renameChat = useStudentStore((s) => s.renameChat);
  const togglePinChat = useStudentStore((s) => s.togglePinChat);
  const deleteChat = useStudentStore((s) => s.deleteChat);

  const [search, setSearch] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => setNowMs(Date.now()));
    const onPointerDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      setMenuOpenId(null);
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

  const filtered = chats.filter((c) =>
    c.title.toLowerCase().includes(search.trim().toLowerCase())
  );
  const grouped = groupThreads(filtered, nowMs);

  const handleNewChat = () => {
    createChat();
    onNavigate?.();
    if (pathname !== "/chat") router.push("/chat");
  };

  const initials = (profile.name || "SH")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] select-none">
      <div
        className={`flex h-14 shrink-0 items-center px-3 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {!collapsed && (
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-[8px] px-1.5 py-1 text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[var(--text-primary)] text-white">
              <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.5} />
            </span>
            <span>Student Helper</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar (Cmd+B)" : "Collapse sidebar (Cmd+B)"}
          className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
      </div>

      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={handleNewChat}
          className={`flex w-full items-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] py-1.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            collapsed ? "justify-center px-0" : "justify-between px-2.5"
          }`}
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            {!collapsed && <span>New chat</span>}
          </span>
          {!collapsed && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onOpenCommandPalette();
              }}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
            >
              ⌘K
            </span>
          )}
        </button>
      </div>

      <nav
        aria-label="Main navigation"
        className="thin-scrollbar max-h-[46vh] space-y-0.5 overflow-y-auto px-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-2.5 rounded-[8px] py-1.5 text-[13px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                collapsed ? "justify-center px-0" : "px-2.5"
              } ${
                active
                  ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[var(--accent)]"
                />
              )}
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-[var(--border-hairline)] pt-2.5">
          <div className="px-3 pb-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search recent chats"
                placeholder="Search chats..."
                className="w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] py-1 pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="thin-scrollbar flex-1 space-y-2.5 overflow-y-auto px-2 pb-3">
            {grouped.map((group) => (
              <div key={group.label}>
                <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                  {group.label}
                </div>
                <ul className="space-y-0.5">
                  {group.items.map((thread) => {
                    const isSelected =
                      pathname === "/chat" && thread.id === activeChatId;
                    const isRenaming = renamingId === thread.id;

                    return (
                      <li key={thread.id} className="group relative">
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              renameChat(thread.id, renameValue);
                              setRenamingId(null);
                            }}
                            className="px-1 py-0.5"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              onBlur={() => {
                                renameChat(thread.id, renameValue);
                                setRenamingId(null);
                              }}
                              className="w-full rounded-[6px] border border-[var(--accent)] bg-[var(--bg-app)] px-2 py-1 text-[12px] text-[var(--text-primary)] focus:outline-none"
                            />
                          </form>
                        ) : (
                          <div
                            className={`flex items-center justify-between rounded-[8px] px-2 py-1 text-[13px] transition-colors duration-150 ${
                              isSelected
                                ? "bg-[var(--bg-selected)] font-medium text-[var(--text-primary)]"
                                : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveChat(thread.id);
                                onNavigate?.();
                                if (pathname !== "/chat") router.push("/chat");
                              }}
                              className="flex-1 truncate text-left focus:outline-none"
                            >
                              {thread.title}
                            </button>
                            <button
                              type="button"
                              aria-label={`Chat options for ${thread.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setMenuOpenId(
                                  menuOpenId === thread.id ? null : thread.id
                                );
                              }}
                              className="ml-1 rounded p-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus:opacity-100 hover:bg-[var(--border-hairline)]"
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        )}

                        {menuOpenId === thread.id && (
                          <div
                            role="menu"
                            onMouseDown={(e) => e.stopPropagation()}
                            className="absolute right-1 top-7 z-30 w-32 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1 shadow-sm"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(thread.id);
                                setRenameValue(thread.title);
                                setMenuOpenId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>Rename</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                togglePinChat(thread.id);
                                setMenuOpenId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                            >
                              <Pin className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>{thread.pinned ? "Unpin" : "Pin"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteChat(thread.id);
                                setMenuOpenId(null);
                                toast.success("Chat deleted");
                              }}
                              className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--error)] hover:bg-[var(--bg-hover)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {collapsed && <div className="flex-1" />}

      {/* Profile menu */}
      <div
        ref={profileRef}
        className="relative border-t border-[var(--border-hairline)] p-2"
      >
        {profileOpen && (
          <div
            role="menu"
            className="absolute bottom-14 left-2 right-2 z-30 min-w-[195px] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1.5 shadow-sm"
          >
            <Link
              href="/settings"
              onClick={() => {
                setProfileOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Settings className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>Settings</span>
            </Link>
            <Link
              href="/settings?section=general"
              onClick={() => {
                setProfileOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Languages className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>Language</span>
            </Link>
            <Link
              href="/settings?section=shortcuts"
              onClick={() => {
                setProfileOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Keyboard className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>Keyboard shortcuts</span>
            </Link>
          </div>
        )}

        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          aria-expanded={profileOpen}
          className={`flex w-full items-center rounded-[8px] p-1.5 transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-selected)] text-[12px] font-semibold text-[var(--text-primary)]">
              {initials}
            </span>
            {!collapsed && (
              <span className="text-left">
                <span className="block text-[13px] font-medium leading-tight text-[var(--text-primary)]">
                  {profile.name}
                </span>
                <span className="block text-[11px] leading-tight text-[var(--text-muted)]">
                  {profile.level}
                </span>
              </span>
            )}
          </span>
          {!collapsed && (
            <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </div>
  );
}
