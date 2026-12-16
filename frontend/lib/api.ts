import { z } from "zod";
import { buildStudentContext } from "@/lib/context";
import { useStudentStore } from "@/lib/store";
import type {
  ChatSummary,
  ClientAction,
  DailyPlan,
  Quiz,
  ScheduleItem,
  StudentContextPayload,
  StudyPlan,
  UsedMemoryRef,
} from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

const StudyPlanSchema = z.object({
  topics: z.array(z.string()),
  hours_per_topic: z.number(),
  total_hours: z.number(),
  tip: z.string(),
});

const DailyPlanSchema = z.object({
  date: z.string(),
  blocks: z.array(
    z.object({
      time_slot: z.string(),
      task: z.string(),
      minutes: z.number(),
      reason: z.string(),
    })
  ),
  priority_note: z.string(),
});

const QuizSchema = z.object({
  topic: z.string(),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).length(4),
      answer_index: z.number().int().min(0).max(3),
      explanation: z.string(),
      topic_tag: z.string().optional().default("general"),
    })
  ),
});

const ChatSummarySchema = z.object({
  title: z.string(),
  summary: z.string(),
  topics: z.array(z.string()),
  key_facts: z.array(z.string()),
  open_questions: z.array(z.string()),
});

const MemoryExtractSchema = z.object({
  candidates: z.array(
    z.object({
      text: z.string(),
      type: z.string().default("fact"),
    })
  ),
});

const NotesSummarySchema = z.object({ summary: z.array(z.string()) });
const KeyTermsSchema = z.object({
  terms: z.array(z.object({ term: z.string(), definition: z.string() })),
});
const FlashcardsSchema = z.object({
  cards: z.array(z.object({ front: z.string(), back: z.string() })),
});
const TextResultSchema = z.object({ text: z.string() });
const NotesAskSchema = z.object({
  answer: z.string(),
  citations: z.array(z.string()).default([]),
});
const HomeworkStepSchema = z.object({
  hints: z.array(z.string()),
  next_step: z.string(),
  full_solution: z.string().nullable().optional(),
});
const EssayFeedbackSchema = z.object({
  score_out_of_10: z.number(),
  strengths: z.array(z.string()),
  issues: z.array(z.string()),
  improved_excerpt: z.string(),
});
const WeeklyReportSchema = z.object({
  headline: z.string(),
  wins: z.array(z.string()),
  focus_areas: z.array(z.string()),
  recommended_next_week: z.array(z.string()),
});
const VisionOcrSchema = z.object({ extracted_text: z.string() });

export interface MindMapNode {
  label: string;
  children: MindMapNode[];
}
const MindMapNodeSchema: z.ZodType<MindMapNode> = z.lazy(() =>
  z.object({
    label: z.string(),
    children: z.array(MindMapNodeSchema).default([]),
  })
);
const MindMapResponseSchema = z.object({ root: MindMapNodeSchema });

const TokenEventSchema = z.object({ text: z.string() });
const ToolCallEventSchema = z.object({
  name: z.string(),
  args: z.record(z.string(), z.unknown()).optional().default({}),
});
const ClientActionSchema = z.object({
  type: z.enum([
    "add_task",
    "complete_task",
    "save_memory",
    "forget_memory",
    "create_flashcards",
    "schedule_study_block",
  ]),
  payload: z.record(z.string(), z.unknown()),
});
const ErrorEventSchema = z.object({ message: z.string() });

export interface ChatStreamHandlers {
  onToken: (text: string) => void;
  onToolCall?: (name: string, args: Record<string, unknown>) => void;
  onClientAction?: (action: ClientAction) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
}

export function getContextForQuery(query: string): {
  studentContext: StudentContextPayload;
  usedMemories: UsedMemoryRef[];
  language: string;
} {
  const s = useStudentStore.getState();
  const built = buildStudentContext(
    {
      profile: s.profile,
      tasks: s.tasks,
      quizAttempts: s.quizAttempts,
      memories: s.memories,
      chats: s.chats,
      notes: s.notes,
      flashcards: s.flashcards,
      studySessions: s.studySessions,
      schedule: s.schedule,
      activityLog: s.activityLog,
      useMemory: s.settings.useMemory,
    },
    query
  );
  return {
    studentContext: built.studentContext,
    usedMemories: built.usedMemories,
    language: s.settings.language,
  };
}

async function postAiJson<T>(
  path: string,
  schema: z.ZodType<T>,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error("Unable to complete request right now. Please try again.");
  }

  const data: unknown = await res.json();
  return schema.parse(data);
}

export async function fetchSchedule(): Promise<ScheduleItem[]> {
  return useStudentStore.getState().schedule;
}

export async function generateStudyPlan(request: string): Promise<StudyPlan> {
  const { studentContext, language } = getContextForQuery(request);
  return postAiJson("/api/plan", StudyPlanSchema, {
    request,
    mode: "planner",
    language,
    student_context: studentContext,
  });
}

export async function generateDailyPlan(
  availableMinutes: number,
  focus: string
): Promise<DailyPlan> {
  const { studentContext, language } = getContextForQuery(focus);
  return postAiJson("/api/plan/daily", DailyPlanSchema, {
    available_minutes: availableMinutes,
    focus,
    mode: "daily_planner",
    language,
    student_context: studentContext,
  });
}

export async function generateQuiz(params: {
  topic?: string;
  noteText?: string;
  useWeakTopics?: boolean;
  difficulty: string;
  count: number;
}): Promise<Quiz> {
  const { studentContext, language } = getContextForQuery(params.topic ?? "quiz");
  return postAiJson("/api/quiz", QuizSchema, {
    topic: params.topic ?? "",
    note_text: params.noteText ?? "",
    use_weak_topics: Boolean(params.useWeakTopics),
    difficulty: params.difficulty,
    count: params.count,
    mode: "quiz",
    language,
    student_context: studentContext,
  });
}

export async function summarizeChatThread(
  messages: { role: "user" | "assistant"; content: string }[]
): Promise<ChatSummary> {
  const { studentContext, language } = getContextForQuery("summarize chat");
  const res = await postAiJson("/api/summarize-chat", ChatSummarySchema, {
    messages,
    mode: "summarize_chat",
    language,
    student_context: studentContext,
  });
  return {
    title: res.title,
    summary: res.summary,
    topics: res.topics,
    keyFacts: res.key_facts,
    openQuestions: res.open_questions,
  };
}

export async function extractMemoryCandidates(
  messages: { role: "user" | "assistant"; content: string }[]
): Promise<{ text: string; type: "fact" | "preference" | "goal" }[]> {
  const { studentContext, language } = getContextForQuery("extract memories");
  const res = await postAiJson("/api/memory/extract", MemoryExtractSchema, {
    messages,
    mode: "memory_extract",
    language,
    student_context: studentContext,
  });
  return res.candidates.map((c) => ({
    text: c.text,
    type:
      c.type === "preference" || c.type === "goal" ? c.type : ("fact" as const),
  }));
}

export async function summarizeNotes(
  notes: string,
  mode: "short" | "detailed" | "bullets" | "eli5" | "exam_revision" = "bullets",
  languageOverride?: string
): Promise<string[]> {
  const { studentContext, language } = getContextForQuery(notes.slice(0, 200));
  const res = await postAiJson("/api/notes/summarize", NotesSummarySchema, {
    notes,
    mode,
    language: languageOverride || language,
    student_context: studentContext,
  });
  return res.summary;
}

export async function extractNoteKeyTerms(notes: string) {
  const { studentContext, language } = getContextForQuery("key terms");
  const res = await postAiJson("/api/notes/key-terms", KeyTermsSchema, {
    notes,
    mode: "key_terms",
    language,
    student_context: studentContext,
  });
  return res.terms;
}

export async function generateNoteFlashcards(notes: string) {
  const { studentContext, language } = getContextForQuery("flashcards");
  const res = await postAiJson("/api/notes/flashcards", FlashcardsSchema, {
    notes,
    mode: "flashcards",
    language,
    student_context: studentContext,
  });
  return res.cards;
}

export async function generateNoteMindMap(notes: string): Promise<MindMapNode> {
  const { studentContext, language } = getContextForQuery("mind map");
  const res = await postAiJson("/api/notes/mind-map", MindMapResponseSchema, {
    notes,
    mode: "mind_map",
    language,
    student_context: studentContext,
  });
  return res.root;
}

export async function translateNoteText(
  notes: string,
  targetLanguage: string
): Promise<string> {
  const { studentContext, language } = getContextForQuery("translate");
  const res = await postAiJson("/api/notes/translate", TextResultSchema, {
    notes,
    target_language: targetLanguage,
    mode: "translate",
    language,
    student_context: studentContext,
  });
  return res.text;
}

export async function rewriteNoteText(
  notes: string,
  style: string
): Promise<string> {
  const { studentContext, language } = getContextForQuery("rewrite");
  const res = await postAiJson("/api/notes/rewrite", TextResultSchema, {
    notes,
    style,
    mode: "rewrite",
    language,
    student_context: studentContext,
  });
  return res.text;
}

export async function askFromNoteChunks(
  question: string,
  chunks: { id: string; text: string }[]
) {
  const { studentContext, language } = getContextForQuery(question);
  return postAiJson("/api/notes/ask", NotesAskSchema, {
    question,
    chunks,
    mode: "notes_ask",
    language,
    student_context: studentContext,
  });
}

export async function requestHomeworkStep(
  problem: string,
  attempt: string,
  revealFullSolution: boolean
) {
  const { studentContext, language } = getContextForQuery(problem);
  return postAiJson("/api/homework/step", HomeworkStepSchema, {
    problem,
    attempt,
    reveal_full_solution: revealFullSolution,
    mode: "homework_step",
    language,
    student_context: studentContext,
  });
}

export async function requestEssayFeedback(essay: string, rubric: string) {
  const { studentContext, language } = getContextForQuery("essay feedback");
  return postAiJson("/api/essay/feedback", EssayFeedbackSchema, {
    essay,
    rubric,
    mode: "essay_feedback",
    language,
    student_context: studentContext,
  });
}

export async function requestWeeklyReport() {
  const { studentContext, language } = getContextForQuery("weekly report");
  return postAiJson("/api/report/weekly", WeeklyReportSchema, {
    mode: "weekly_report",
    language,
    student_context: studentContext,
  });
}

export async function extractImageOcr(
  imageBase64: string,
  mimeType: string
): Promise<string> {
  const { studentContext, language } = getContextForQuery("ocr");
  const res = await postAiJson("/api/vision/ocr", VisionOcrSchema, {
    image_base64: imageBase64,
    mime_type: mimeType,
    mode: "vision_ocr",
    language,
    student_context: studentContext,
  });
  return res.extracted_text;
}

export async function streamChat(
  threadId: string,
  message: string,
  handlers: ChatStreamHandlers,
  options?: {
    signal?: AbortSignal;
    history?: { role: "user" | "assistant"; content: string }[];
    mode?: string;
    language?: string;
    studentContext?: StudentContextPayload;
  }
): Promise<void> {
  const fallback = getContextForQuery(message);
  const res = await fetch(`${API_BASE_URL}/api/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      thread_id: threadId,
      message,
      mode: options?.mode ?? "Tutor",
      language: options?.language ?? fallback.language,
      history: (options?.history ?? []).slice(-20),
      student_context: options?.studentContext ?? fallback.studentContext,
    }),
    signal: options?.signal,
  });

  if (!res.ok || !res.body) {
    throw new Error("Unable to connect to the AI assistant.");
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
        if (resToken.success) handlers.onToken(resToken.data.text);
      } else if (currentEvent === "tool_call") {
        const resTool = ToolCallEventSchema.safeParse(parsed);
        if (resTool.success) {
          handlers.onToolCall?.(resTool.data.name, resTool.data.args);
        }
      } else if (currentEvent === "client_action") {
        const resAct = ClientActionSchema.safeParse(parsed);
        if (resAct.success) handlers.onClientAction?.(resAct.data);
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
    for (const line of lines) processLine(line);
  }

  if (buffer.trim()) processLine(buffer);
}
