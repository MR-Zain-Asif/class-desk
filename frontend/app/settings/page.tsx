"use client";

import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  clearLocalHistory,
  loadSettings,
  loadThreads,
  saveSettings,
} from "@/lib/api";
import type { LanguagePreference, ModelProvider, UserSettings } from "@/types";

type SettingsSection = "general" | "model" | "data" | "shortcuts";

const SHORTCUTS = [
  { keys: "Cmd / Ctrl + K", action: "Open command palette" },
  { keys: "Cmd / Ctrl + B", action: "Collapse or expand sidebar" },
  { keys: "Enter", action: "Send message in chat" },
  { keys: "Shift + Enter", action: "Insert new line in composer" },
  { keys: "1 - 4", action: "Select quiz answer in focus mode" },
];

export default function SettingsPage() {
  const [section, setSection] = useState<SettingsSection>("general");
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const update = (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
    toast.success("Settings saved");
  };

  const handleExport = () => {
    const payload = {
      settings,
      threads: loadThreads(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-helper-export.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported");
  };

  const handleConfirmClear = () => {
    clearLocalHistory();
    window.dispatchEvent(new CustomEvent("student-helper:new-chat"));
    window.dispatchEvent(new CustomEvent("student-helper:threads-updated"));
    setConfirmOpen(false);
    toast.success("Chat history cleared");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Manage your language, AI model preferences, and local study data.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <nav aria-label="Settings sections" className="space-y-1">
          {(
            [
              { id: "general", label: "General" },
              { id: "model", label: "Model" },
              { id: "data", label: "Data" },
              { id: "shortcuts", label: "Keyboard shortcuts" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium transition-colors duration-150 ${
                section === item.id
                  ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6">
          {section === "general" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                General
              </h2>
              <div>
                <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                  Language
                </span>
                <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  Preferred language for AI explanations.
                </p>
                <div className="mt-3 inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1">
                  {(["English", "Roman Urdu"] as LanguagePreference[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={settings.language === lang}
                      onClick={() => update({ language: lang })}
                      className={`rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                        settings.language === lang
                          ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === "model" && (
            <div className="space-y-5">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Model
              </h2>
              <div>
                <label
                  htmlFor="settings-provider"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Provider
                </label>
                <select
                  id="settings-provider"
                  value={settings.provider}
                  onChange={(e) =>
                    update({ provider: e.target.value as ModelProvider })
                  }
                  className="mt-1.5 w-full max-w-xs rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="OpenAI">OpenAI</option>
                  <option value="Anthropic">Anthropic</option>
                  <option value="Google">Google</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-model-name"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Model Name
                </label>
                <input
                  id="settings-model-name"
                  type="text"
                  value={settings.modelName}
                  onChange={(e) => update({ modelName: e.target.value })}
                  className="mt-1.5 w-full max-w-xs rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-2 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex max-w-xs items-center justify-between">
                  <label
                    htmlFor="settings-temp"
                    className="text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    Temperature
                  </label>
                  <span className="tabular-nums text-[12px] text-[var(--text-secondary)]">
                    {settings.temperature.toFixed(1)}
                  </span>
                </div>
                <input
                  id="settings-temp"
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={settings.temperature}
                  onChange={(e) =>
                    update({ temperature: Number(e.target.value) })
                  }
                  className="mt-2 w-full max-w-xs accent-[var(--accent)]"
                />
              </div>
            </div>
          )}

          {section === "data" && (
            <div className="space-y-5">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Data
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>Export chats (JSON)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--error)]/40 bg-[var(--error)]/10 px-3.5 py-2 text-[13px] font-medium text-[var(--error)] hover:opacity-90"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Clear history</span>
                </button>
              </div>

              {confirmOpen && (
                <div
                  role="alertdialog"
                  aria-label="Confirm clear history"
                  className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-4"
                >
                  <p className="text-[13px] font-medium text-[var(--text-primary)]">
                    Clear all local chat threads?
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                    This removes saved conversations from this browser.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(false)}
                      className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmClear}
                      className="rounded-[8px] bg-[var(--error)] px-3 py-1.5 text-[12px] font-medium text-white"
                    >
                      Yes, clear history
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {section === "shortcuts" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                Keyboard shortcuts
              </h2>
              <div className="divide-y divide-[var(--border-hairline)]">
                {SHORTCUTS.map((s) => (
                  <div
                    key={s.keys}
                    className="flex items-center justify-between py-2.5 text-[13px]"
                  >
                    <span className="text-[var(--text-secondary)]">{s.action}</span>
                    <kbd className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-2 py-0.5 font-mono text-[12px] text-[var(--text-primary)]">
                      {s.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
