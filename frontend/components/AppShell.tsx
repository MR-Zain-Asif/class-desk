"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { WifiOff, X } from "lucide-react";
import { Toaster, toast } from "sonner";
import { CommandPalette } from "@/components/CommandPalette";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import {
  THREAD_STORAGE_KEY,
  createThreadId,
  loadSettings,
  loadSidebarCollapsed,
  loadThreads,
  resetThreadId,
  saveSettings,
  saveSidebarCollapsed,
} from "@/lib/api";
import type { ChatThread, ModelProvider } from "@/types";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState("");
  const [provider, setProvider] = useState<ModelProvider>("OpenAI");
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setCollapsed(loadSidebarCollapsed());
      setThreads(loadThreads());
      setProvider(loadSettings().provider);
      setIsOffline(!navigator.onLine);
      const savedThread = window.localStorage.getItem(THREAD_STORAGE_KEY);
      setActiveThreadId(savedThread || createThreadId());
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleThreadsSync = () => setThreads(loadThreads());
    const handleActiveThreadSync = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (detail?.id) setActiveThreadId(detail.id);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("student-helper:threads-updated", handleThreadsSync);
    window.addEventListener("student-helper:select-thread", handleActiveThreadSync);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("student-helper:threads-updated", handleThreadsSync);
      window.removeEventListener("student-helper:select-thread", handleActiveThreadSync);
    };
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      saveSidebarCollapsed(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        handleToggleCollapse();
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleToggleCollapse]);

  const handleNewChat = () => {
    const fresh = resetThreadId();
    setActiveThreadId(fresh);
    window.dispatchEvent(new CustomEvent("student-helper:new-chat"));
    setMobileOpen(false);
    if (pathname !== "/chat") {
      router.push("/chat");
    }
  };

  const handleProviderChange = (nextProvider: ModelProvider) => {
    setProvider(nextProvider);
    const current = loadSettings();
    saveSettings({ ...current, provider: nextProvider });
  };

  const handleShareChat = async () => {
    const active = threads.find((t) => t.id === activeThreadId);
    if (!active || active.messages.length === 0) {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
      return;
    }
    const markdown = active.messages
      .map((m) => `**${m.role === "user" ? "You" : "Student Helper"}:**\n${m.content}`)
      .join("\n\n---\n\n");
    await navigator.clipboard.writeText(markdown);
    toast.success("Chat exported to clipboard as Markdown");
  };

  const isChatRoute = pathname === "/chat";

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-150 ease-out lg:block ${
          collapsed ? "w-[64px]" : "w-[260px]"
        }`}
      >
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={handleToggleCollapse}
          threads={threads}
          activeThreadId={activeThreadId}
          onThreadsChange={setThreads}
          onNewChat={handleNewChat}
          onOpenCommandPalette={() => setCmdOpen(true)}
        />
      </aside>

      {/* Mobile Sheet Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#09090B]/25"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-[260px] bg-[var(--bg-sidebar)] shadow-sm">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-2 top-3.5 z-20 inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <Sidebar
              collapsed={false}
              onToggleCollapse={() => setMobileOpen(false)}
              threads={threads}
              activeThreadId={activeThreadId}
              onThreadsChange={setThreads}
              onNewChat={handleNewChat}
              onOpenCommandPalette={() => {
                setMobileOpen(false);
                setCmdOpen(true);
              }}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {isOffline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-[var(--warning)]/30 bg-[var(--warning)]/10 px-4 py-1.5 text-[12px] font-medium text-[var(--warning)]"
          >
            <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>You appear to be offline. Some features may be unavailable.</span>
          </div>
        )}

        <TopBar
          provider={provider}
          onProviderChange={handleProviderChange}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onShareChat={() => void handleShareChat()}
        />

        <main
          className={
            isChatRoute
              ? "min-h-0 flex-1 overflow-hidden"
              : "thin-scrollbar min-h-0 flex-1 overflow-y-auto"
          }
        >
          {isChatRoute ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6">
              {children}
            </div>
          )}
        </main>
      </div>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        threads={threads}
        onNewChat={handleNewChat}
      />

      <Toaster position="bottom-right" richColors={false} />
    </div>
  );
}
