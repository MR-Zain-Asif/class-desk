"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  FileText,
  HelpCircle,
  MessageSquare,
  Settings,
  WifiOff,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import { CommandPalette } from "@/components/CommandPalette";
import { OnboardingModal } from "@/components/OnboardingModal";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { useStudentStore } from "@/lib/store";

const MOBILE_TABS = [
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/quiz", label: "Quiz", icon: HelpCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const onboardingCompleted = useStudentStore(
    (s) => s.profile.onboardingCompleted
  );

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setIsOffline(!navigator.onLine);
      if (!onboardingCompleted) {
        setOnboardingOpen(true);
      }
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [onboardingCompleted]);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => !prev);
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
            <span>Offline mode. Local data remains available.</span>
          </div>
        )}

        <TopBar
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenCommandPalette={() => setCmdOpen(true)}
        />

        <main
          className={
            isChatRoute
              ? "min-h-0 flex-1 overflow-hidden pb-14 lg:pb-0"
              : "thin-scrollbar min-h-0 flex-1 overflow-y-auto pb-16 lg:pb-0"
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

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed bottom-0 left-0 right-0 z-30 flex h-14 items-center justify-around border-t border-[var(--border-hairline)] bg-[var(--bg-app)] lg:hidden"
        >
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.5} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <OnboardingModal
        open={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
      />
      <Toaster position="bottom-right" richColors={false} />
    </div>
  );
}
