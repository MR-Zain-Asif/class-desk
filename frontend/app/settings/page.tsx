"use client";

import { useEffect, useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { AlertTriangle, Download, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { storageAdapter, type StorageUsage } from "@/lib/storage";
import { useStudentStore } from "@/lib/store";
import type { LanguagePreference, ModelProvider } from "@/types";

type SettingsSection = "general" | "model" | "privacy" | "data" | "shortcuts";

const SHORTCUTS = [
  { keys: "Cmd / Ctrl + K", action: "Open command palette" },
  { keys: "Cmd / Ctrl + B", action: "Collapse or expand sidebar" },
  { keys: "Enter", action: "Send message in chat" },
  { keys: "Shift + Enter", action: "Insert new line in composer" },
  { keys: "1 - 4", action: "Select quiz / flashcard rating" },
];

export default function SettingsPage() {
  const settings = useStudentStore((s) => s.settings);
  const updateSettings = useStudentStore((s) => s.updateSettings);
  const archiveOldChats = useStudentStore((s) => s.archiveOldChats);
  const exportAllJson = useStudentStore((s) => s.exportAllJson);
  const importAllJson = useStudentStore((s) => s.importAllJson);
  const resetEverything = useStudentStore((s) => s.resetEverything);

  const [section, setSection] = useState<SettingsSection>("general");
  const [usage, setUsage] = useState<StorageUsage>({
    usedBytes: 0,
    quotaBytes: 5 * 1024 * 1024,
    percent: 0,
  });
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setUsage(storageAdapter.estimateUsage());
      setNowMs(Date.now());
    });
  }, []);

  const daysSinceBackup =
    settings.lastBackupAt && nowMs
      ? differenceInCalendarDays(new Date(nowMs), new Date(settings.lastBackupAt))
      : null;

  const handleExport = () => {
    const json = exportAllJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-helper-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup exported");
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      importAllJson(text, importMode);
      setUsage(storageAdapter.estimateUsage());
      toast.success(`Backup imported (${importMode})`);
    } catch {
      toast.error("Invalid backup file");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          All your data lives locally in this browser. Nothing is stored on the server.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-[210px_1fr]">
        <nav aria-label="Settings sections" className="space-y-1">
          {(
            [
              { id: "general", label: "General" },
              { id: "model", label: "Model" },
              { id: "privacy", label: "Memory & privacy" },
              { id: "data", label: "Data & backup" },
              { id: "shortcuts", label: "Keyboard shortcuts" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex w-full rounded-[8px] px-3 py-2 text-left text-[13px] font-medium ${
                section === item.id
                  ? "bg-[var(--bg-selected)] text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-6">
          {section === "general" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold">General</h2>
              <div>
                <span className="block text-[13px] font-medium">Language</span>
                <div className="mt-2 inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1">
                  {(["English", "Roman Urdu", "Urdu"] as LanguagePreference[]).map(
                    (lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          updateSettings({ language: lang });
                          toast.success(`Language set to ${lang}`);
                        }}
                        className={`rounded-[6px] px-3 py-1.5 text-[13px] font-medium ${
                          settings.language === lang
                            ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {lang}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {section === "model" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold">Model</h2>
              <div>
                <label className="block text-[13px] font-medium">Provider</label>
                <select
                  value={settings.provider}
                  onChange={(e) =>
                    updateSettings({ provider: e.target.value as ModelProvider })
                  }
                  className="mt-1.5 w-full max-w-xs rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[13px]"
                >
                  <option value="Groq">Groq</option>
                  <option value="OpenAI">OpenAI</option>
                  <option value="Anthropic">Anthropic</option>
                  <option value="Google">Google</option>
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium">Model Name</label>
                <input
                  type="text"
                  value={settings.modelName}
                  onChange={(e) => updateSettings({ modelName: e.target.value })}
                  className="mt-1.5 w-full max-w-xs rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[13px]"
                />
              </div>
            </div>
          )}

          {section === "privacy" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold">Memory &amp; Privacy</h2>
              <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={settings.useMemory}
                  onChange={(e) => updateSettings({ useMemory: e.target.checked })}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>Include student context &amp; memories in AI requests</span>
              </label>
              <p className="text-[12px] text-[var(--text-secondary)]">
                The backend is stateless and never stores or logs your messages, notes, or context.
              </p>
            </div>
          )}

          {section === "data" && (
            <div className="space-y-5">
              <h2 className="text-[16px] font-semibold">Data &amp; Backup</h2>

              <div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-[var(--text-secondary)]">
                    LocalStorage usage
                  </span>
                  <span className="tabular-nums font-medium">
                    {(usage.usedBytes / 1024).toFixed(1)} KB ({usage.percent}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                  <div
                    className={`h-full ${
                      usage.percent >= 80 ? "bg-[var(--warning)]" : "bg-[var(--accent)]"
                    }`}
                    style={{ width: `${usage.percent}%` }}
                  />
                </div>
                {usage.percent >= 80 && (
                  <div className="mt-2 flex items-center justify-between rounded-[8px] bg-[var(--warning)]/10 p-2.5 text-[12px] text-[var(--warning)]">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
                      Storage above 80%. Archive old chats or export a backup.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const removed = archiveOldChats(10);
                        setUsage(storageAdapter.estimateUsage());
                        toast.success(`Archived ${removed} old chats`);
                      }}
                      className="font-semibold underline"
                    >
                      Archive old chats
                    </button>
                  </div>
                )}
              </div>

              <div className="text-[12px] text-[var(--text-secondary)]">
                Last backup:{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {daysSinceBackup === null
                    ? "Never"
                    : daysSinceBackup === 0
                      ? "Today"
                      : `${daysSinceBackup} days ago`}
                </span>
                {(daysSinceBackup === null || daysSinceBackup >= 7) && (
                  <span className="ml-2 text-[var(--warning)]">
                    (Recommended: export weekly)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>Export all JSON</span>
                </button>

                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
                  className="rounded-[8px] border border-[var(--border-hairline)] px-2.5 py-2 text-[12px]"
                >
                  <option value="merge">Import: Merge</option>
                  <option value="replace">Import: Replace</option>
                </select>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] px-3.5 py-2 text-[13px] font-medium hover:bg-[var(--bg-hover)]">
                  <Upload className="h-4 w-4" strokeWidth={1.5} />
                  <span>Import JSON</span>
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImportFile(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--error)]/40 bg-[var(--error)]/10 px-3.5 py-2 text-[13px] font-medium text-[var(--error)]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Delete everything</span>
                </button>

                {confirmDeleteAll && (
                  <div className="mt-3 flex items-center justify-between rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3 text-[13px]">
                    <span>Reset all local chats, notes, tasks, and memories?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAll(false)}
                        className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1 text-[12px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetEverything();
                          setConfirmDeleteAll(false);
                          setUsage(storageAdapter.estimateUsage());
                          toast.success("All local data cleared");
                        }}
                        className="rounded-[6px] bg-[var(--error)] px-2.5 py-1 text-[12px] text-white"
                      >
                        Confirm delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === "shortcuts" && (
            <div className="space-y-4">
              <h2 className="text-[16px] font-semibold">Keyboard shortcuts</h2>
              <div className="divide-y divide-[var(--border-hairline)]">
                {SHORTCUTS.map((s) => (
                  <div key={s.keys} className="flex justify-between py-2.5 text-[13px]">
                    <span className="text-[var(--text-secondary)]">{s.action}</span>
                    <kbd className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-2 py-0.5 font-mono text-[12px]">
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
