"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  CheckSquare,
  ChevronRight,
  FileText,
  GraduationCap,
  HelpCircle,
  Keyboard,
  Languages,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  THREAD_STORAGE_KEY,
  deleteThreadById,
  renameThreadById,
} from "@/lib/api";
import type { ChatThread } from "@/types";

const NAV_ITEMS = [
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/plan", label: "Study Plan", icon: CalendarClock },
  { href: "/quiz", label: "Quiz", icon: HelpCircle },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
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
  const oneDay = 1000 * 60 * 60 * 24;

  const groups: { label: string; items: ChatThread[] }[] = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Previous 7 days", items: [] },
  ];

  for (const t of threads) {
    const ts = new Date(t.updatedAt).getTime();
    if (ts >= startOfToday) {
      groups[0].items.push(t);
    } else if (ts >= startOfToday - oneDay) {
      groups[1].items.push(t);
    } else {
      groups[2].items.push(t);
    }
  }

  return groups.filter((g) => g.items.length > 0);
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  threads,
  activeThreadId,
  onThreadsChange,
  onNewChat,
  onOpenCommandPalette,
  onNavigate,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  threads: ChatThread[];
  activeThreadId: string;
  onThreadsChange: (next: ChatThread[]) => void;
  onNewChat: () => void;
  onOpenCommandPalette: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void Promise.resolve().then(() => setNowMs(Date.now()));
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      setMenuOpenId(null);
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

  const filteredThreads = threads.filter((t) =>
    t.title.toLowerCase().includes(search.trim().toLowerCase())
  );
  const grouped = groupThreads(filteredThreads, nowMs);

  const selectThread = (id: string) => {
    try {
      window.localStorage.setItem(THREAD_STORAGE_KEY, id);
    } catch {
      // Ignore storage error
    }
    window.dispatchEvent(
      new CustomEvent("student-helper:select-thread", { detail: { id } })
    );
    onNavigate?.();
    if (pathname !== "/chat") {
      router.push("/chat");
    }
  };

  const commitRename = (id: string) => {
    const next = renameThreadById(id, renameValue);
    onThreadsChange(next);
    setRenamingId(null);
    setMenuOpenId(null);
  };

  const handleDelete = (id: string) => {
    const next = deleteThreadById(id);
    onThreadsChange(next);
    setMenuOpenId(null);
    toast.success("Chat deleted");
    if (id === activeThreadId) {
      onNewChat();
    }
  };

  return (
    <div className="flex h-full flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] select-none">
      {/* Top logo + collapse toggle */}
      <div
        className={`flex h-14 items-center px-3 ${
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

      {/* New chat button */}
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={onNewChat}
          title="New chat"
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
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-1.5 py-0.5 text-[11px] font-normal text-[var(--text-muted)]"
            >
              ⌘K
            </span>
          )}
        </button>
      </div>

      {/* Primary Nav */}
      <nav aria-label="Main navigation" className="space-y-0.5 px-2">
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

      {/* Recent chats */}
      {!collapsed && (
        <div className="mt-4 flex min-h-0 flex-1 flex-col border-t border-[var(--border-hairline)] pt-3">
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
                className="w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] py-1 pl-8 pr-2.5 text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
              />
            </div>
          </div>

          <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto px-2 pb-3">
            {grouped.length === 0 ? (
              <p className="px-2 py-2 text-[12px] text-[var(--text-muted)]">
                No matching chats
              </p>
            ) : (
              grouped.map((group) => (
                <div key={group.label}>
                  <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                    {group.label}
                  </div>
                  <ul className="space-y-0.5">
                    {group.items.map((thread) => {
                      const isSelected =
                        pathname === "/chat" && thread.id === activeThreadId;
                      const isRenaming = renamingId === thread.id;

                      return (
                        <li key={thread.id} className="group relative">
                          {isRenaming ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                commitRename(thread.id);
                              }}
                              className="px-1 py-0.5"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onBlur={() => commitRename(thread.id)}
                                className="w-full rounded-[6px] border border-[var(--accent)] bg-[var(--bg-app)] px-2 py-1 text-[12px] text-[var(--text-primary)] focus:outline-none"
                              />
                            </form>
                          ) : (
                            <div
                              className={`flex items-center justify-between rounded-[8px] px-2 py-1.5 text-[13px] transition-colors duration-150 ${
                                isSelected
                                  ? "bg-[var(--bg-selected)] font-medium text-[var(--text-primary)]"
                                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => selectThread(thread.id)}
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
                                <MoreHorizontal
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.5}
                                />
                              </button>
                            </div>
                          )}

                          {menuOpenId === thread.id && (
                            <div
                              role="menu"
                              className="absolute right-1 top-8 z-30 w-32 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1 shadow-sm"
                            >
                              <button
                                type="button"
                                role="menuitem"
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
                                role="menuitem"
                                onClick={() => handleDelete(thread.id)}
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
              ))
            )}
          </div>
        </div>
      )}

      {collapsed && <div className="flex-1" />}

      {/* Bottom user profile row */}
      <div ref={profileRef} className="relative border-t border-[var(--border-hairline)] p-2">
        {profileOpen && (
          <div
            role="menu"
            className="absolute bottom-14 left-2 right-2 z-30 min-w-[200px] rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-1.5 shadow-sm"
          >
            <Link
              href="/settings"
              onClick={() => {
                setProfileOpen(false);
                onNavigate?.();
              }}
              role="menuitem"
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
              role="menuitem"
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
              role="menuitem"
              className="flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              <Keyboard className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              <span>Keyboard shortcuts</span>
            </Link>
            <div className="my-1 border-t border-[var(--border-hairline)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setProfileOpen(false);
                toast.info("Signed out of local session");
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[var(--error)] hover:bg-[var(--bg-hover)]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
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
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-selected)] text-[12px] font-semibold text-[var(--text-primary)] border border-[var(--border-hairline)]">
              ZA
            </span>
            {!collapsed && (
              <span className="text-left">
                <span className="block text-[13px] font-medium leading-tight text-[var(--text-primary)]">
                  Zain
                </span>
                <span className="block text-[11px] leading-tight text-[var(--text-muted)]">
                  Student Plan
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
