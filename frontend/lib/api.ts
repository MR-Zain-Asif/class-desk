import { z } from "zod";
import type {
  ChatMessage,
  ChatThread,
  DashboardStats,
  GlossaryItem,
  Quiz,
  ScheduleItem,
  StudyPlan,
  TaskPriority,
  TaskRecord,
  UserSettings,
} from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

export const THREAD_STORAGE_KEY = "student_helper_thread_id";
const THREADS_STORAGE_KEY = "student_helper_threads_v1";
const SETTINGS_STORAGE_KEY = "student_helper_settings_v1";
const SIDEBAR_STORAGE_KEY = "student_helper_sidebar_collapsed";
const CUSTOM_FLASHCARDS_KEY = "student_helper_custom_flashcards";

const ScheduleResponseSchema = z.object({
  courses: z.array(z.object({ name: z.string(), timing: z.string() })),
});

const GlossaryResponseSchema = z.object({
  terms: z.array(z.object({ term: z.string(), meaning: z.string() })),
});

const StudyPlanSchema = z.object({
  topics: z.array(z.string()),
  hours_per_topic: z.number(),
  total_hours: z.number(),
  tip: z.string(),
});

const QuizSchema = z.object({
  topic: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).length(4),
      answer_index: z.number().int().min(0).max(3),
      explanation: z.string(),
    })
  ),
});

const SummarizeResponseSchema = z.object({
  summary: z.array(z.string()),
});

const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  due: z.string().nullable().optional(),
  done: z.boolean(),
});

const TaskListResponseSchema = z.object({
  tasks: z.array(TaskSchema),
});

const TokenEventSchema = z.object({ text: z.string() });
const ToolCallEventSchema = z.object({
  name: z.string(),
  args: z.record(z.string(), z.unknown()).optional().default({}),
});
const ErrorEventSchema = z.object({ message: z.string() });

export interface ChatStreamHandlers {
  onToken: (text: string) => void;
  onToolCall?: (name: string, args: Record<string, unknown>) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
}

async function fetchJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody: unknown = await res.json();
      if (
        typeof errBody === "object" &&
        errBody !== null &&
        "detail" in errBody &&
        typeof (errBody as { detail: unknown }).detail === "string"
      ) {
        detail = (errBody as { detail: string }).detail;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(detail);
  }

  const data: unknown = await res.json();
  return schema.parse(data);
}

function enrichSchedule(items: { name: string; timing: string }[]): ScheduleItem[] {
  return items.map((item, idx) => {
    const dayPart = item.timing.split(",")[0]?.trim() || "Weekly";
    return {
      ...item,
      day: dayPart,
      isNext: idx === 0,
    };
  });
}

export async function fetchSchedule(): Promise<ScheduleItem[]> {
  try {
    const data = await fetchJson("/api/schedule", ScheduleResponseSchema);
    return enrichSchedule(data.courses);
  } catch {
    return enrichSchedule([
      { name: "LangChain", timing: "Sat, 3-6 PM" },
      { name: "Python Basics", timing: "Mon & Wed, 6-8 PM" },
      { name: "Prompt Engineering", timing: "Tue, 5-7 PM" },
      { name: "RAG & Vector Databases", timing: "Thu, 6-8 PM" },
      { name: "FastAPI & Deployment", timing: "Sun, 2-5 PM" },
    ]);
  }
}

export async function addScheduleCourse(
  name: string,
  timing: string
): Promise<ScheduleItem> {
  const item = await fetchJson(
    "/api/schedule",
    z.object({ name: z.string(), timing: z.string() }),
    {
      method: "POST",
      body: JSON.stringify({ name, timing }),
    }
  );
  return { ...item, day: item.timing.split(",")[0]?.trim() || "Weekly" };
}

export async function fetchGlossary(): Promise<GlossaryItem[]> {
  let base: GlossaryItem[] = [];
  try {
    const data = await fetchJson("/api/glossary", GlossaryResponseSchema);
    base = data.terms;
  } catch {
    base = [
      {
        term: "Agent",
        meaning:
          "An AI system that uses an LLM to decide which tools to call and in what order to complete a goal.",
      },
      {
        term: "RAG",
        meaning:
          "Retrieval-Augmented Generation: fetching relevant external documents before generating an answer.",
      },
      {
        term: "Checkpointer",
        meaning:
          "A persistence layer that saves agent state per thread_id for multi-turn memory.",
      },
      {
        term: "SSE",
        meaning:
          "Server-Sent Events: a one-way HTTP streaming protocol for pushing tokens to the browser.",
      },
    ];
  }
  const custom = loadCustomFlashcards();
  return [...custom, ...base];
}

export function loadCustomFlashcards(): GlossaryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_FLASHCARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (x): x is GlossaryItem =>
          typeof x === "object" &&
          x !== null &&
          typeof (x as GlossaryItem).term === "string" &&
          typeof (x as GlossaryItem).meaning === "string"
      );
    }
  } catch {
    // Ignore invalid storage
  }
  return [];
}

export function saveCustomFlashcards(items: GlossaryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadCustomFlashcards();
    window.localStorage.setItem(
      CUSTOM_FLASHCARDS_KEY,
      JSON.stringify([...items, ...existing].slice(0, 30))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function generateStudyPlan(request: string): Promise<StudyPlan> {
  return fetchJson("/api/plan", StudyPlanSchema, {
    method: "POST",
    body: JSON.stringify({ request }),
  });
}

export async function generateQuiz(topic: string, count: number): Promise<Quiz> {
  return fetchJson("/api/quiz", QuizSchema, {
    method: "POST",
    body: JSON.stringify({ topic, count }),
  });
}

export async function summarizeNotes(notes: string): Promise<string[]> {
  const data = await fetchJson("/api/summarize", SummarizeResponseSchema, {
    method: "POST",
    body: JSON.stringify({ notes }),
  });
  return data.summary;
}

export async function fetchTasks(): Promise<TaskRecord[]> {
  const data = await fetchJson("/api/tasks", TaskListResponseSchema);
  return data.tasks.map((t, idx) => ({
    id: t.id,
    title: t.title,
    due: t.due ?? null,
    done: t.done,
    priority: idx % 3 === 0 ? "high" : "medium",
  }));
}

export async function createTask(
  title: string,
  due?: string,
  priority: TaskPriority = "medium"
): Promise<TaskRecord> {
  const t = await fetchJson("/api/tasks", TaskSchema, {
    method: "POST",
    body: JSON.stringify({ title, due: due?.trim() ? due.trim() : null }),
  });
  return {
    id: t.id,
    title: t.title,
    due: t.due ?? null,
    done: t.done,
    priority,
  };
}

export async function updateTask(
  taskId: string,
  updates: { title?: string; due?: string | null; done?: boolean }
): Promise<TaskRecord> {
  const t = await fetchJson(
    `/api/tasks/${encodeURIComponent(taskId)}`,
    TaskSchema,
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    }
  );
  return {
    id: t.id,
    title: t.title,
    due: t.due ?? null,
    done: t.done,
    priority: "medium",
  };
}

export async function fetchDashboardStats(
  range: "7d" | "30d" = "7d"
): Promise<DashboardStats> {
  let tasksDone = 5;
  try {
    const tasks = await fetchTasks();
    if (tasks.length > 0) {
      tasksDone = tasks.filter((t) => t.done).length;
    }
  } catch {
    // Fallback if backend is offline
  }

  const levels: (0 | 1 | 2 | 3 | 4)[] = [
    1, 2, 3, 2, 0, 4, 3, 2, 1, 3, 4, 2, 1, 0, 2, 3, 4, 3, 2, 1, 4, 2, 3, 4, 3,
    2, 4, 3,
  ];
  const heatmap = levels.map((level, i) => ({
    date: `Day ${i + 1}`,
    level,
  }));

  const multiplier = range === "30d" ? 4 : 1;

  return {
    studyHours: Number((14.5 * multiplier).toFixed(1)),
    studyHoursDelta: "+2.5h vs last week",
    quizzesTaken: 6 * multiplier,
    quizzesDelta: "+2 vs last week",
    avgScore: range === "30d" ? 82 : 86,
    avgScoreDelta: "+4% vs last week",
    tasksDone,
    tasksDoneDelta: "+3 vs last week",
    weeklyHours: [
      { day: "Mon", hours: 1.5 },
      { day: "Tue", hours: 2.0 },
      { day: "Wed", hours: 2.5 },
      { day: "Thu", hours: 1.0 },
      { day: "Fri", hours: 2.0 },
      { day: "Sat", hours: 3.5 },
      { day: "Sun", hours: 2.0 },
    ],
    quizScores: [
      { label: "W1", score: 72 },
      { label: "W2", score: 76 },
      { label: "W3", score: 81 },
      { label: "W4", score: 84 },
      { label: "W5", score: 88 },
      { label: "W6", score: 92 },
    ],
    heatmap,
    weakTopics: [
      { topic: "LangGraph Checkpointers", accuracy: 58 },
      { topic: "SSE Streaming Parsers", accuracy: 65 },
      { topic: "RAG Chunking Strategies", accuracy: 72 },
    ],
  };
}

export function loadSettings(): UserSettings {
  const defaults: UserSettings = {
    provider: "OpenAI",
    modelName: "gpt-5.5",
    temperature: 0.3,
    language: "English",
  };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null) {
      const obj = parsed as Partial<UserSettings>;
      return {
        provider:
          obj.provider === "Anthropic" || obj.provider === "Google"
            ? obj.provider
            : "OpenAI",
        modelName:
          typeof obj.modelName === "string" && obj.modelName.trim()
            ? obj.modelName
            : defaults.modelName,
        temperature:
          typeof obj.temperature === "number" ? obj.temperature : defaults.temperature,
        language: obj.language === "Roman Urdu" ? "Roman Urdu" : "English",
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return defaults;
}

export function saveSettings(settings: UserSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

export function loadSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore storage error
  }
}

export function createThreadId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `thread-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getSeedThreads(): ChatThread[] {
  const now = Date.now();
  return [
    {
      id: "seed-schedule",
      title: "LangChain class schedule",
      updatedAt: new Date(now - 1000 * 60 * 45).toISOString(),
      messages: [],
    },
    {
      id: "seed-rag",
      title: "RAG vs fine-tuning notes",
      updatedAt: new Date(now - 1000 * 60 * 60 * 26).toISOString(),
      messages: [],
    },
    {
      id: "seed-study",
      title: "Weekend study plan (6h)",
      updatedAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
      messages: [],
    },
  ];
}

export function loadThreads(): ChatThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) {
      const seeded = getSeedThreads();
      window.localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ChatThread[];
    }
  } catch {
    // Ignore storage errors
  }
  return getSeedThreads();
}

export function saveThreads(threads: ChatThread[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage errors
  }
}

export function upsertThreadMessages(
  threadId: string,
  messages: ChatMessage[],
  explicitTitle?: string
): ChatThread[] {
  const threads = loadThreads();
  const firstUserMsg = messages.find((m) => m.role === "user")?.content ?? "";
  const autoTitle =
    explicitTitle ||
    (firstUserMsg ? firstUserMsg.slice(0, 42) : "New conversation");

  const idx = threads.findIndex((t) => t.id === threadId);
  const updated: ChatThread = {
    id: threadId,
    title: idx >= 0 && threads[idx].title !== "New conversation"
      ? threads[idx].title
      : autoTitle,
    updatedAt: new Date().toISOString(),
    messages,
  };

  const next =
    idx >= 0
      ? [updated, ...threads.filter((t) => t.id !== threadId)]
      : [updated, ...threads];

  saveThreads(next);
  return next;
}

export function renameThreadById(threadId: string, title: string): ChatThread[] {
  const threads = loadThreads().map((t) =>
    t.id === threadId ? { ...t, title: title.trim() || t.title } : t
  );
  saveThreads(threads);
  return threads;
}

export function deleteThreadById(threadId: string): ChatThread[] {
  const threads = loadThreads().filter((t) => t.id !== threadId);
  saveThreads(threads);
  return threads;
}

export function resetThreadId(): string {
  const fresh = createThreadId();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THREAD_STORAGE_KEY, fresh);
    } catch {
      // Ignore storage errors
    }
  }
  return fresh;
}

export function clearLocalHistory(): string {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(THREADS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return resetThreadId();
}

export async function streamChat(
  threadId: string,
  message: string,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ thread_id: threadId, message }),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Chat stream failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "";

  const processLine = (line: string): void => {
    const trimmed = line.replace(/\r$/, "");
    if (trimmed === "") {
      currentEvent = "";
      return;
    }
    if (trimmed.startsWith("event:")) {
      currentEvent = trimmed.slice(6).trim();
      return;
    }
    if (trimmed.startsWith("data:")) {
      const rawData = trimmed.slice(5).trim();
      if (!rawData) return;

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawData);
      } catch {
        return;
      }

      if (currentEvent === "token") {
        const resToken = TokenEventSchema.safeParse(parsed);
        if (resToken.success) {
          handlers.onToken(resToken.data.text);
        }
      } else if (currentEvent === "tool_call") {
        const resTool = ToolCallEventSchema.safeParse(parsed);
        if (resTool.success) {
          handlers.onToolCall?.(resTool.data.name, resTool.data.args);
        }
      } else if (currentEvent === "error") {
        const resErr = ErrorEventSchema.safeParse(parsed);
        handlers.onError?.(
          resErr.success
            ? resErr.data.message
            : "An error occurred while streaming."
        );
      } else if (currentEvent === "done") {
        handlers.onDone?.();
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }
}
