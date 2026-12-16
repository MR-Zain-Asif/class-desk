"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Brain, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { useStudentStore } from "@/lib/store";

export default function MemoryPage() {
  const router = useRouter();
  const profile = useStudentStore((s) => s.profile);
  const quizAttempts = useStudentStore((s) => s.quizAttempts);
  const memories = useStudentStore((s) => s.memories);
  const chats = useStudentStore((s) => s.chats);
  const useMemory = useStudentStore((s) => s.settings.useMemory);
  const updateSettings = useStudentStore((s) => s.updateSettings);
  const addMemory = useStudentStore((s) => s.addMemory);
  const updateMemory = useStudentStore((s) => s.updateMemory);
  const deleteMemory = useStudentStore((s) => s.deleteMemory);
  const clearAllMemories = useStudentStore((s) => s.clearAllMemories);
  const setActiveChat = useStudentStore((s) => s.setActiveChat);

  const [tab, setTab] = useState<"overview" | "memories" | "timeline">("overview");
  const [search, setSearch] = useState("");
  const [newMem, setNewMem] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  // Compute weak/strong topics from quizAttempts
  const agg: Record<string, { s: number; t: number }> = {};
  for (const q of quizAttempts) {
    if (!agg[q.topic]) agg[q.topic] = { s: 0, t: 0 };
    agg[q.topic].s += q.score;
    agg[q.topic].t += q.total;
  }
  const weakTopics = Object.entries(agg)
    .filter(([, v]) => (v.s / Math.max(v.t, 1)) * 100 < 70)
    .map(([k]) => k);
  const strongTopics = Object.entries(agg)
    .filter(([, v]) => (v.s / Math.max(v.t, 1)) * 100 >= 85)
    .map(([k]) => k);

  const filteredMemories = memories.filter((m) =>
    m.text.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Memory
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Inspect what Student Helper knows about you, all stored locally.
          </p>
        </div>

        <div className="inline-flex rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1">
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "memories", label: `Memories (${memories.length})` },
              { id: "timeline", label: "Chat timeline" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-[6px] px-3 py-1 text-[12px] font-medium ${
                tab === t.id
                  ? "bg-[var(--bg-app)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-[12px] border border-[var(--border-hairline)] p-5">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Student Profile
            </h2>
            <dl className="mt-3 divide-y divide-[var(--border-hairline)] text-[13px]">
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Name</dt>
                <dd className="font-medium">{profile.name}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[var(--text-secondary)]">Level</dt>
                <dd className="font-medium">{profile.level}</dd>
              </div>
              <div className="py-2">
                <dt className="text-[var(--text-secondary)]">Goals</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {profile.goals.map((g) => (
                    <span
                      key={g}
                      className="rounded-full bg-[var(--bg-sidebar)] px-2.5 py-0.5 text-[12px] border border-[var(--border-hairline)]"
                    >
                      {g}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </section>

          <section className="space-y-4 rounded-[12px] border border-[var(--border-hairline)] p-5">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Exams &amp; Topic Mastery
            </h2>
            <div className="space-y-2 text-[13px]">
              <div className="text-[12px] font-medium text-[var(--text-muted)]">
                Upcoming Exams
              </div>
              {profile.exams.length === 0 ? (
                <p className="text-[var(--text-muted)]">No exams set.</p>
              ) : (
                profile.exams.map((ex) => (
                  <div key={ex.id} className="flex justify-between">
                    <span>{ex.title}</span>
                    <span className="tabular-nums text-[var(--accent)]">{ex.date}</span>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-[var(--border-hairline)] pt-3 text-[13px]">
              <div className="text-[12px] font-medium text-[var(--text-muted)]">
                Weak Topics
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                {weakTopics.length > 0 ? weakTopics.join(", ") : "None detected yet"}
              </p>
              <div className="mt-3 text-[12px] font-medium text-[var(--text-muted)]">
                Strong Topics
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                {strongTopics.length > 0 ? strongTopics.join(", ") : "Complete quizzes to compute"}
              </p>
            </div>
          </section>
        </div>
      )}

      {tab === "memories" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium">
              <input
                type="checkbox"
                checked={useMemory}
                onChange={(e) => updateSettings({ useMemory: e.target.checked })}
                className="h-4 w-4 rounded accent-[var(--accent)]"
              />
              <span>Use memory in AI requests</span>
            </label>

            {memories.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-[12px] font-medium text-[var(--error)] hover:underline"
              >
                Delete all memories
              </button>
            )}
          </div>

          {confirmClear && (
            <div className="flex items-center justify-between rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-3 text-[13px]">
              <span>Delete all saved memories?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-1 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllMemories();
                    setConfirmClear(false);
                    toast.success("All memories deleted");
                  }}
                  className="rounded-[6px] bg-[var(--error)] px-2.5 py-1 text-[12px] text-white"
                >
                  Confirm
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories..."
              className="flex-1 rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[13px]"
            />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMem.trim()) return;
                addMemory(newMem, "fact");
                setNewMem("");
                toast.success("Memory saved");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newMem}
                onChange={(e) => setNewMem(e.target.value)}
                placeholder="Add new memory..."
                className="rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[13px]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {filteredMemories.length === 0 ? (
            <EmptyState
              icon={Brain}
              title="No memories saved"
              description="Use /remember in chat or add facts here for the AI to personalize your study help."
            />
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)] rounded-[12px] border border-[var(--border-hairline)] px-4">
              {filteredMemories.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                  {editingId === m.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        updateMemory(m.id, editText);
                        setEditingId(null);
                      }}
                      className="flex flex-1 gap-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="flex-1 rounded-[6px] border border-[var(--accent)] px-2 py-1 text-[13px]"
                      />
                      <button
                        type="submit"
                        className="rounded-[6px] bg-[var(--accent)] px-2.5 py-1 text-[12px] text-white"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <span className="text-[var(--text-primary)]">{m.text}</span>
                        <span className="ml-2 text-[11px] text-[var(--text-muted)]">
                          {format(new Date(m.createdAt), "MMM d")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(m.id);
                            setEditText(m.text);
                          }}
                          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMemory(m.id)}
                          className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--error)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "timeline" && (
        <div className="space-y-3">
          {chats.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border-hairline)] p-4"
            >
              <div className="space-y-1">
                <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {c.title}
                </div>
                <div className="text-[12px] text-[var(--text-muted)]">
                  {format(new Date(c.updatedAt), "MMM d, yyyy")} &middot;{" "}
                  {c.messages.length} messages
                </div>
                {c.summary && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {c.summary.topics.map((tp) => (
                      <span
                        key={tp}
                        className="rounded-full bg-[var(--bg-sidebar)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] border border-[var(--border-hairline)]"
                      >
                        {tp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveChat(c.id);
                  router.push("/chat");
                }}
                className="rounded-[8px] border border-[var(--border-hairline)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Continue chat
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
