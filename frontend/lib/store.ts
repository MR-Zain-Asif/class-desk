import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  CURRENT_SCHEMA_VERSION,
  runStorageMigrations,
  storageAdapter,
} from "@/lib/storage";
import type {
  ActivityEvent,
  ActivityEventType,
  ChatMessage,
  ChatSummary,
  ChatThread,
  ClientAction,
  FlashcardSM2,
  MemoryItem,
  NoteRecord,
  QuizAttempt,
  ScheduleItem,
  StudentProfile,
  StudyBlock,
  StudyPlan,
  StudySession,
  TaskPriority,
  TaskRecord,
  UserSettings,
} from "@/types";

export const STORE_STORAGE_KEY = "sh_app_state_v1";

function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const zustandStorage: StateStorage = {
  getItem: (name) => storageAdapter.get(name),
  setItem: (name, value) => storageAdapter.set(name, value),
  removeItem: (name) => storageAdapter.remove(name),
};

const DEFAULT_SCHEDULE: ScheduleItem[] = [
  { name: "LangChain", timing: "Sat, 3-6 PM", day: "Sat", isNext: true },
  { name: "Python Basics", timing: "Mon & Wed, 6-8 PM", day: "Mon & Wed" },
  { name: "Prompt Engineering", timing: "Tue, 5-7 PM", day: "Tue" },
  { name: "RAG & Vector Databases", timing: "Thu, 6-8 PM", day: "Thu" },
  { name: "FastAPI & Deployment", timing: "Sun, 2-5 PM", day: "Sun" },
];

const DEFAULT_FLASHCARDS: FlashcardSM2[] = [
  {
    id: "fc_seed_1",
    deck: "AI Fundamentals",
    front: "Agentic AI",
    back: "AI systems built around autonomous agents that plan steps, invoke tools, maintain memory, and iterate toward a goal.",
    interval: 1,
    repetition: 0,
    easeFactor: 2.5,
    dueAt: new Date(0).toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: "fc_seed_2",
    deck: "AI Fundamentals",
    front: "RAG",
    back: "Retrieval-Augmented Generation: fetching relevant external documents and passing them to the LLM before generating an answer.",
    interval: 1,
    repetition: 0,
    easeFactor: 2.5,
    dueAt: new Date(0).toISOString(),
    createdAt: new Date().toISOString(),
  },
];

export interface StudentStoreState {
  profile: StudentProfile;
  chats: ChatThread[];
  activeChatId: string;
  tasks: TaskRecord[];
  quizAttempts: QuizAttempt[];
  notes: NoteRecord[];
  flashcards: FlashcardSM2[];
  studySessions: StudySession[];
  studyBlocks: StudyBlock[];
  schedule: ScheduleItem[];
  latestPlan: StudyPlan | null;
  memories: MemoryItem[];
  settings: UserSettings;
  activityLog: ActivityEvent[];

  // Profile & Settings
  updateProfile: (patch: Partial<StudentProfile>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;

  // Activity
  logActivity: (
    type: ActivityEventType,
    refId: string,
    meta?: Record<string, string | number>
  ) => void;

  // Chats
  createChat: (title?: string) => string;
  setActiveChat: (id: string) => void;
  setChatMessages: (chatId: string, messages: ChatMessage[]) => void;
  renameChat: (chatId: string, title: string) => void;
  togglePinChat: (chatId: string) => void;
  deleteChat: (chatId: string) => void;
  setChatSummary: (chatId: string, summary: ChatSummary) => void;
  archiveOldChats: (keepCount?: number) => number;

  // Tasks
  addTask: (
    title: string,
    dueAt?: string | null,
    priority?: TaskPriority,
    source?: "manual" | "ai"
  ) => TaskRecord;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (fromId: string, toId: string) => void;

  // Quizzes
  addQuizAttempt: (attempt: Omit<QuizAttempt, "id">) => QuizAttempt;

  // Notes
  createNote: (title?: string, contentMd?: string, tags?: string[]) => NoteRecord;
  updateNote: (
    id: string,
    patch: Partial<Pick<NoteRecord, "title" | "contentMd" | "tags">>
  ) => void;
  deleteNote: (id: string) => void;

  // Flashcards (SM-2)
  addFlashcards: (
    deck: string,
    cards: { front: string; back: string }[]
  ) => FlashcardSM2[];
  reviewFlashcard: (id: string, quality: 1 | 2 | 3 | 4) => void;

  // Study sessions, blocks, schedule, plan
  logStudySession: (
    subject: string,
    minutes: number,
    mode: "focus" | "break"
  ) => void;
  addStudyBlock: (
    title: string,
    date: string,
    startTime: string,
    minutes: number
  ) => StudyBlock;
  addScheduleCourse: (name: string, timing: string) => void;
  setLatestPlan: (plan: StudyPlan | null) => void;

  // Memories
  addMemory: (
    text: string,
    type?: "fact" | "preference" | "goal",
    sourceChatId?: string
  ) => MemoryItem;
  updateMemory: (id: string, text: string) => void;
  deleteMemory: (id: string) => void;
  clearAllMemories: () => void;

  // Client Actions from backend SSE (returns undo callback)
  applyClientAction: (action: ClientAction) => {
    label: string;
    undo: () => void;
  } | null;

  // Backup & Reset
  exportAllJson: () => string;
  importAllJson: (raw: string, mode: "merge" | "replace") => void;
  resetEverything: () => void;
}

const initialChatId = uid("chat");

const INITIAL_DATA = {
  profile: {
    name: "Zain",
    level: "Intermediate",
    goals: ["Master LangChain v1", "Build Agentic AI apps"],
    language: "English" as const,
    exams: [{ id: "ex_1", title: "AI Agents Assessment", date: "2026-12-24" }],
    onboardingCompleted: true,
  },
  chats: [
    {
      id: initialChatId,
      title: "New conversation",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    },
  ],
  activeChatId: initialChatId,
  tasks: [] as TaskRecord[],
  quizAttempts: [] as QuizAttempt[],
  notes: [] as NoteRecord[],
  flashcards: DEFAULT_FLASHCARDS,
  studySessions: [] as StudySession[],
  studyBlocks: [] as StudyBlock[],
  schedule: DEFAULT_SCHEDULE,
  latestPlan: null as StudyPlan | null,
  memories: [] as MemoryItem[],
  settings: {
    provider: "Groq" as const,
    modelName: "openai/gpt-oss-20b",
    temperature: 0.3,
    language: "English" as const,
    useMemory: true,
    lastBackupAt: null as string | null,
  },
  activityLog: [] as ActivityEvent[],
};

if (typeof window !== "undefined") {
  runStorageMigrations();
}

export const useStudentStore = create<StudentStoreState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      updateProfile: (patch) =>
        set((s) => ({ profile: { ...s.profile, ...patch } })),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      logActivity: (type, refId, meta = {}) =>
        set((s) => ({
          activityLog: [
            {
              id: uid("act"),
              type,
              ts: new Date().toISOString(),
              refId,
              meta,
            },
            ...s.activityLog,
          ].slice(0, 500),
        })),

      createChat: (title = "New conversation") => {
        const id = uid("chat");
        const now = new Date().toISOString();
        const chat: ChatThread = {
          id,
          title,
          createdAt: now,
          updatedAt: now,
          messages: [],
        };
        set((s) => ({
          chats: [chat, ...s.chats],
          activeChatId: id,
        }));
        get().logActivity("chat_started", id, { title });
        return id;
      },

      setActiveChat: (id) => set({ activeChatId: id }),

      setChatMessages: (chatId, messages) =>
        set((s) => {
          const firstUser = messages.find((m) => m.role === "user")?.content ?? "";
          const exists = s.chats.some((c) => c.id === chatId);
          const now = new Date().toISOString();
          if (!exists) {
            return {
              chats: [
                {
                  id: chatId,
                  title: firstUser ? firstUser.slice(0, 44) : "New conversation",
                  createdAt: now,
                  updatedAt: now,
                  messages,
                },
                ...s.chats,
              ],
            };
          }
          return {
            chats: s.chats.map((c) =>
              c.id === chatId
                ? {
                    ...c,
                    title:
                      c.title === "New conversation" && firstUser
                        ? firstUser.slice(0, 44)
                        : c.title,
                    updatedAt: now,
                    messages,
                  }
                : c
            ),
          };
        }),

      renameChat: (chatId, title) =>
        set((s) => ({
          chats: s.chats.map((c) =>
            c.id === chatId ? { ...c, title: title.trim() || c.title } : c
          ),
        })),

      togglePinChat: (chatId) =>
        set((s) => ({
          chats: s.chats.map((c) =>
            c.id === chatId ? { ...c, pinned: !c.pinned } : c
          ),
        })),

      deleteChat: (chatId) =>
        set((s) => {
          const next = s.chats.filter((c) => c.id !== chatId);
          if (next.length === 0) {
            const freshId = uid("chat");
            const now = new Date().toISOString();
            return {
              chats: [
                {
                  id: freshId,
                  title: "New conversation",
                  createdAt: now,
                  updatedAt: now,
                  messages: [],
                },
              ],
              activeChatId: freshId,
            };
          }
          return {
            chats: next,
            activeChatId:
              s.activeChatId === chatId ? next[0].id : s.activeChatId,
          };
        }),

      setChatSummary: (chatId, summary) => {
        set((s) => ({
          chats: s.chats.map((c) =>
            c.id === chatId ? { ...c, summary, title: summary.title || c.title } : c
          ),
        }));
        get().logActivity("chat_summarized", chatId, { title: summary.title });
      },

      archiveOldChats: (keepCount = 15) => {
        const current = get().chats;
        if (current.length <= keepCount) return 0;
        const pinned = current.filter((c) => c.pinned || c.id === get().activeChatId);
        const rest = current
          .filter((c) => !c.pinned && c.id !== get().activeChatId)
          .slice(0, Math.max(0, keepCount - pinned.length));
        const kept = [...pinned, ...rest];
        const removed = current.length - kept.length;
        set({ chats: kept });
        return removed;
      },

      addTask: (title, dueAt = null, priority = "medium", source = "manual") => {
        const task: TaskRecord = {
          id: uid("task"),
          title: title.trim(),
          dueAt: dueAt || null,
          priority,
          createdAt: new Date().toISOString(),
          completedAt: null,
          source,
        };
        set((s) => ({ tasks: [task, ...s.tasks] }));
        get().logActivity("task_created", task.id, { title: task.title });
        return task;
      },

      toggleTask: (id) => {
        const target = get().tasks.find((t) => t.id === id);
        if (!target) return;
        const nowDone = !target.completedAt;
        const completedAt = nowDone ? new Date().toISOString() : null;
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, completedAt } : t)),
        }));
        if (nowDone) {
          get().logActivity("task_completed", id, { title: target.title });
        }
      },

      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      reorderTasks: (fromId, toId) =>
        set((s) => {
          const fromIdx = s.tasks.findIndex((t) => t.id === fromId);
          const toIdx = s.tasks.findIndex((t) => t.id === toId);
          if (fromIdx < 0 || toIdx < 0) return s;
          const copy = [...s.tasks];
          const [moved] = copy.splice(fromIdx, 1);
          copy.splice(toIdx, 0, moved);
          return { tasks: copy };
        }),

      addQuizAttempt: (attemptData) => {
        const attempt: QuizAttempt = { ...attemptData, id: uid("quiz") };
        set((s) => ({ quizAttempts: [attempt, ...s.quizAttempts] }));
        get().logActivity("quiz_finished", attempt.id, {
          topic: attempt.topic,
          score: attempt.score,
          total: attempt.total,
        });
        return attempt;
      },

      createNote: (title = "Untitled Note", contentMd = "", tags = []) => {
        const now = new Date().toISOString();
        const note: NoteRecord = {
          id: uid("note"),
          title: title.trim() || "Untitled Note",
          contentMd,
          tags,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ notes: [note, ...s.notes] }));
        get().logActivity("note_created", note.id, { title: note.title });
        return note;
      },

      updateNote: (id, patch) =>
        set((s) => ({
          notes: s.notes.map((n) =>
            n.id === id
              ? { ...n, ...patch, updatedAt: new Date().toISOString() }
              : n
          ),
        })),

      deleteNote: (id) =>
        set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      addFlashcards: (deck, cards) => {
        const now = new Date().toISOString();
        const created: FlashcardSM2[] = cards.map((c) => ({
          id: uid("fc"),
          deck: deck.trim() || "General",
          front: c.front.trim(),
          back: c.back.trim(),
          interval: 1,
          repetition: 0,
          easeFactor: 2.5,
          dueAt: now,
          createdAt: now,
        }));
        set((s) => ({ flashcards: [...created, ...s.flashcards] }));
        return created;
      },

      reviewFlashcard: (id, quality) => {
        // SM-2 algorithm: 1=Again, 2=Hard, 3=Good, 4=Easy
        const qScore = quality === 1 ? 1 : quality === 2 ? 3 : quality === 3 ? 4 : 5;
        set((s) => ({
          flashcards: s.flashcards.map((card) => {
            if (card.id !== id) return card;
            let rep = card.repetition;
            let interval = card.interval;
            let ef = card.easeFactor;

            if (qScore < 3) {
              rep = 0;
              interval = 1;
            } else {
              if (rep === 0) interval = 1;
              else if (rep === 1) interval = 6;
              else interval = Math.round(interval * ef);
              rep += 1;
            }

            ef = Math.max(
              1.3,
              ef + (0.1 - (5 - qScore) * (0.08 + (5 - qScore) * 0.02))
            );
            const dueDate = new Date(
              Date.now() + interval * 24 * 60 * 60 * 1000
            ).toISOString();

            return {
              ...card,
              repetition: rep,
              interval,
              easeFactor: Number(ef.toFixed(2)),
              dueAt: dueDate,
            };
          }),
        }));
        get().logActivity("card_reviewed", id, { quality });
      },

      logStudySession: (subject, minutes, mode) => {
        const now = new Date();
        const session: StudySession = {
          id: uid("sess"),
          subject,
          minutes,
          mode,
          startedAt: new Date(now.getTime() - minutes * 60000).toISOString(),
          finishedAt: now.toISOString(),
        };
        set((s) => ({ studySessions: [session, ...s.studySessions] }));
        get().logActivity("session_logged", session.id, { subject, minutes });
      },

      addStudyBlock: (title, date, startTime, minutes) => {
        const block: StudyBlock = {
          id: uid("blk"),
          title,
          date,
          startTime,
          minutes,
        };
        set((s) => ({ studyBlocks: [block, ...s.studyBlocks] }));
        return block;
      },

      addScheduleCourse: (name, timing) =>
        set((s) => {
          const clean = name.trim();
          const day = timing.split(",")[0]?.trim() || "Weekly";
          const rest = s.schedule.filter(
            (c) => c.name.toLowerCase() !== clean.toLowerCase()
          );
          return { schedule: [{ name: clean, timing: timing.trim(), day }, ...rest] };
        }),

      setLatestPlan: (plan) => set({ latestPlan: plan }),

      addMemory: (text, type = "fact", sourceChatId) => {
        const mem: MemoryItem = {
          id: uid("mem"),
          text: text.trim(),
          type,
          createdAt: new Date().toISOString(),
          sourceChatId,
        };
        set((s) => ({ memories: [mem, ...s.memories] }));
        get().logActivity("memory_saved", mem.id, { type });
        return mem;
      },

      updateMemory: (id, text) =>
        set((s) => ({
          memories: s.memories.map((m) =>
            m.id === id ? { ...m, text: text.trim() } : m
          ),
        })),

      deleteMemory: (id) =>
        set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),

      clearAllMemories: () => set({ memories: [] }),

      applyClientAction: (action) => {
        const p = action.payload;
        if (action.type === "add_task") {
          const title = String(p.title ?? "").trim();
          if (!title) return null;
          const due = typeof p.due === "string" ? p.due : null;
          const prio =
            p.priority === "high" || p.priority === "low" ? p.priority : "medium";
          const created = get().addTask(title, due, prio, "ai");
          return {
            label: `Added task "${created.title}"`,
            undo: () => get().deleteTask(created.id),
          };
        }
        if (action.type === "complete_task") {
          const targetId = String(p.id ?? "").toLowerCase();
          const found = get().tasks.find(
            (t) =>
              t.id.toLowerCase() === targetId ||
              t.title.toLowerCase().includes(targetId)
          );
          if (!found || found.completedAt) return null;
          get().toggleTask(found.id);
          return {
            label: `Completed "${found.title}"`,
            undo: () => get().toggleTask(found.id),
          };
        }
        if (action.type === "save_memory") {
          const text = String(p.text ?? "").trim();
          if (!text) return null;
          const memType =
            p.type === "preference" || p.type === "goal" ? p.type : "fact";
          const created = get().addMemory(text, memType);
          return {
            label: `Saved memory: "${created.text}"`,
            undo: () => get().deleteMemory(created.id),
          };
        }
        if (action.type === "forget_memory") {
          const id = String(p.id ?? "");
          const old = get().memories.find((m) => m.id === id);
          if (!old) return null;
          get().deleteMemory(id);
          return {
            label: "Forgot memory",
            undo: () => get().addMemory(old.text, old.type, old.sourceChatId),
          };
        }
        if (action.type === "create_flashcards") {
          const deck = String(p.deck ?? "General");
          const rawCards = Array.isArray(p.cards) ? p.cards : [];
          const valid = rawCards
            .map((c) => ({
              front: String((c as { front?: unknown }).front ?? ""),
              back: String((c as { back?: unknown }).back ?? ""),
            }))
            .filter((c) => c.front && c.back);
          if (valid.length === 0) return null;
          const created = get().addFlashcards(deck, valid);
          const ids = new Set(created.map((c) => c.id));
          return {
            label: `Created ${created.length} flashcards in "${deck}"`,
            undo: () =>
              set((s) => ({
                flashcards: s.flashcards.filter((f) => !ids.has(f.id)),
              })),
          };
        }
        if (action.type === "schedule_study_block") {
          const title = String(p.title ?? "Study Block");
          const date = String(p.date ?? new Date().toISOString().slice(0, 10));
          const startTime = String(p.start_time ?? "15:00");
          const minutes = Number(p.minutes ?? 60) || 60;
          const blk = get().addStudyBlock(title, date, startTime, minutes);
          return {
            label: `Scheduled "${title}" on ${date}`,
            undo: () =>
              set((s) => ({
                studyBlocks: s.studyBlocks.filter((b) => b.id !== blk.id),
              })),
          };
        }
        return null;
      },

      exportAllJson: () => {
        const s = get();
        const now = new Date().toISOString();
        set({ settings: { ...s.settings, lastBackupAt: now } });
        return JSON.stringify(
          {
            schemaVersion: CURRENT_SCHEMA_VERSION,
            exportedAt: now,
            state: {
              profile: s.profile,
              chats: s.chats,
              tasks: s.tasks,
              quizAttempts: s.quizAttempts,
              notes: s.notes,
              flashcards: s.flashcards,
              studySessions: s.studySessions,
              studyBlocks: s.studyBlocks,
              schedule: s.schedule,
              memories: s.memories,
              settings: { ...s.settings, lastBackupAt: now },
              activityLog: s.activityLog,
            },
          },
          null,
          2
        );
      },

      importAllJson: (raw, mode) => {
        const parsed = JSON.parse(raw) as { state?: Partial<StudentStoreState> };
        const incoming = parsed.state;
        if (!incoming || typeof incoming !== "object") {
          throw new Error("Invalid backup file format.");
        }
        if (mode === "replace") {
          set((s) => ({
            ...s,
            ...incoming,
            activeChatId:
              incoming.chats?.[0]?.id ?? s.activeChatId,
          }));
          return;
        }
        // Merge mode: prepend unique items by id
        set((s) => {
          const mergeById = <T extends { id: string }>(cur: T[], add?: T[]) => {
            if (!Array.isArray(add)) return cur;
            const seen = new Set(cur.map((x) => x.id));
            return [...add.filter((x) => !seen.has(x.id)), ...cur];
          };
          return {
            chats: mergeById(s.chats, incoming.chats),
            tasks: mergeById(s.tasks, incoming.tasks),
            quizAttempts: mergeById(s.quizAttempts, incoming.quizAttempts),
            notes: mergeById(s.notes, incoming.notes),
            flashcards: mergeById(s.flashcards, incoming.flashcards),
            studySessions: mergeById(s.studySessions, incoming.studySessions),
            studyBlocks: mergeById(s.studyBlocks, incoming.studyBlocks),
            memories: mergeById(s.memories, incoming.memories),
            activityLog: mergeById(s.activityLog, incoming.activityLog),
          };
        });
      },

      resetEverything: () => {
        const freshId = uid("chat");
        const now = new Date().toISOString();
        set({
          ...INITIAL_DATA,
          chats: [
            {
              id: freshId,
              title: "New conversation",
              createdAt: now,
              updatedAt: now,
              messages: [],
            },
          ],
          activeChatId: freshId,
        });
      },
    }),
    {
      name: STORE_STORAGE_KEY,
      version: CURRENT_SCHEMA_VERSION,
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);

// Multi-tab sync via browser storage event
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === STORE_STORAGE_KEY) {
      void useStudentStore.persist.rehydrate();
    }
  });
}
