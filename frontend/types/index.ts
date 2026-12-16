export type ModelProvider = "OpenAI" | "Anthropic" | "Google" | "Groq";
export type LanguagePreference = "English" | "Roman Urdu" | "Urdu";
export type TaskPriority = "high" | "medium" | "low";
export type QuizDifficulty = "Beginner" | "Intermediate" | "Advanced";
export type ChatMode =
  | "Tutor"
  | "Homework helper"
  | "Exam prep"
  | "ELI5"
  | "Roman Urdu";

export interface ExamItem {
  id: string;
  title: string;
  date: string;
}

export interface StudentProfile {
  name: string;
  level: string;
  goals: string[];
  language: LanguagePreference;
  exams: ExamItem[];
  onboardingCompleted: boolean;
}

export interface ToolStep {
  id: string;
  name: string;
  status: "running" | "done";
  input?: Record<string, unknown>;
  output?: string;
}

export interface UsedMemoryRef {
  kind: "quiz" | "task" | "chat" | "memory" | "note";
  label: string;
  href: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolSteps?: ToolStep[];
  usedMemories?: UsedMemoryRef[];
  isStreaming?: boolean;
  feedback?: "up" | "down" | null;
}

export interface ChatSummary {
  title: string;
  summary: string;
  topics: string[];
  keyFacts: string[];
  openQuestions: string[];
}

export interface ChatThread {
  id: string;
  title: string;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  summary?: ChatSummary;
}

export interface TaskRecord {
  id: string;
  title: string;
  dueAt: string | null;
  priority: TaskPriority;
  createdAt: string;
  completedAt?: string | null;
  source: "manual" | "ai";
}

export interface QuizQuestionRecord {
  question: string;
  options: string[];
  correctIndex: number;
  chosenIndex: number | null;
  explanation: string;
  topicTag: string;
}

export interface QuizAttempt {
  id: string;
  topic: string;
  difficulty: QuizDifficulty;
  startedAt: string;
  finishedAt: string;
  score: number;
  total: number;
  durationSec: number;
  questions: QuizQuestionRecord[];
}

export interface MemoryItem {
  id: string;
  text: string;
  type: "fact" | "preference" | "goal";
  createdAt: string;
  sourceChatId?: string;
}

export interface NoteRecord {
  id: string;
  title: string;
  contentMd: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardSM2 {
  id: string;
  deck: string;
  front: string;
  back: string;
  interval: number;
  repetition: number;
  easeFactor: number;
  dueAt: string;
  createdAt: string;
}

export interface StudySession {
  id: string;
  subject: string;
  minutes: number;
  mode: "focus" | "break";
  startedAt: string;
  finishedAt: string;
}

export interface StudyBlock {
  id: string;
  title: string;
  date: string;
  startTime: string;
  minutes: number;
}

export type ActivityEventType =
  | "task_created"
  | "task_completed"
  | "quiz_finished"
  | "note_created"
  | "chat_started"
  | "chat_summarized"
  | "session_logged"
  | "card_reviewed"
  | "memory_saved";

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  ts: string;
  refId: string;
  meta: Record<string, string | number>;
}

export interface UserSettings {
  provider: ModelProvider;
  modelName: string;
  temperature: number;
  language: LanguagePreference;
  useMemory: boolean;
  lastBackupAt: string | null;
}

export interface ScheduleItem {
  name: string;
  timing: string;
  day?: string;
  isNext?: boolean;
}

export interface StudyPlan {
  topics: string[];
  hours_per_topic: number;
  total_hours: number;
  tip: string;
}

export interface DailyBlock {
  time_slot: string;
  task: string;
  minutes: number;
  reason: string;
}

export interface DailyPlan {
  date: string;
  blocks: DailyBlock[];
  priority_note: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
  topic_tag?: string;
}

export interface Quiz {
  topic: string;
  questions: QuizQuestion[];
}

export interface ClientAction {
  type:
    | "add_task"
    | "complete_task"
    | "save_memory"
    | "forget_memory"
    | "create_flashcards"
    | "schedule_study_block";
  payload: Record<string, unknown>;
}

export interface StudentContextPayload {
  profile?: {
    name?: string;
    level?: string;
    goals?: string[];
    language?: string;
    exams?: { title: string; date: string }[];
  };
  today?: { date: string; timezone: string };
  tasks?: {
    open: { title: string; dueAt?: string | null; priority?: string; createdAt?: string }[];
    overdue: { title: string; dueAt?: string | null; priority?: string }[];
    completed_recent: { title: string; completedAt?: string | null }[];
  };
  quizzes?: {
    attempts: {
      topic: string;
      difficulty?: string;
      score: number;
      total: number;
      percent?: number;
      finishedAt?: string;
      durationSec?: number;
    }[];
    topic_accuracy: Record<string, number>;
    weak_topics: string[];
    strong_topics: string[];
  };
  activity_digest?: {
    tasks_created: number;
    tasks_completed: number;
    quizzes_taken: number;
    study_minutes: number;
    notes_created: number;
    cards_reviewed: number;
    events: string[];
  };
  memories?: { id: string; text: string; createdAt: string; type?: string }[];
  chat_summaries?: { title: string; date: string; topics: string[]; summary: string }[];
  notes_index?: { title: string; tags: string[] }[];
  flashcards?: { due_count: number; weak_decks: string[] };
  schedule?: { name: string; timing: string }[];
}
