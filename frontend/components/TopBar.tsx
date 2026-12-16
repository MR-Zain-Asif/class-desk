"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, HelpCircle, Menu, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { ModelProvider } from "@/types";

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/chat": "Chat",
  "/plan": "Study Plan",
  "/quiz": "Quiz & Flashcards",
  "/notes": "Notes",
  "/tasks": "Tasks",
  "/dashboard": "Dashboard",
  "/settings": "Settings",
};

const PROVIDERS: ModelProvider[] = ["OpenAI", "Anthropic", "Google"];

export function TopBar({
  provider,
  onProviderChange,
  onOpenMobileMenu,
  onShareChat,
}: {
  provider: ModelProvider;
  onProviderChange: (p: ModelProvider) => void;
  onOpenMobileMenu: () => void;
  onShareChat: () => void;
}) {
  const pathname = usePathname();
  const [modelOpen, setModelOpen] = useState(false);
  const modelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (modelRef.current && !modelRef.current.contains(e.target as Node)) {
        setModelOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

  const pageTitle = PAGE_TITLES[pathname] ?? "Student Helper";

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-2 text-[14px]">
          <span className="hidden text-[var(--text-muted)] sm:inline">
            Student Helper
          </span>
          <span className="hidden text-[var(--text-muted)] sm:inline">/</span>
          <span className="font-medium text-[var(--text-primary)]">
            {pageTitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Model selector dropdown */}
        <div ref={modelRef} className="relative">
          <button
            type="button"
            onClick={() => setModelOpen((prev) => !prev)}
            aria-expanded={modelOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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
                  role="menuitem"
                  onClick={() => {
                    onProviderChange(p);
                    setModelOpen(false);
                    toast.success(`Model provider set to ${p}`);
                  }}
                  className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] ${
                    p === provider
                      ? "bg-[var(--bg-selected)] font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <span>{p}</span>
                  {p === provider && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onShareChat}
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={1.5} />
          <span className="hidden sm:inline">Share</span>
        </button>

        <Link
          href="/settings?section=shortcuts"
          aria-label="Help and keyboard shortcuts"
          title="Keyboard shortcuts"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <HelpCircle className="h-4 w-4" strokeWidth={1.5} />
        </Link>
      </div>
    </header>
  );
}
