export type ModelProvider = "OpenAI" | "Anthropic" | "Google";
export type LanguagePreference = "English" | "Roman Urdu";
export type TaskPriority = "high" | "medium" | "low";
export type QuizDifficulty = "Beginner" | "Intermediate" | "Advanced";

export interface ToolStep {
  id: string;
  name: string;
  status: "running" | "done";
  input?: Record<string, unknown>;
  output?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolSteps?: ToolStep[];
  isStreaming?: boolean;
  feedback?: "up" | "down" | null;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ScheduleItem {
  name: string;
  timing: string;
  day?: string;
  isNext?: boolean;
}

export interface GlossaryItem {
  term: string;
  meaning: string;
}

export interface StudyPlan {
  topics: string[];
  hours_per_topic: number;
  total_hours: number;
  tip: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
}

export interface Quiz {
  topic: string;
  questions: QuizQuestion[];
}

export interface TaskRecord {
  id: string;
  title: string;
  due: string | null;
  done: boolean;
  priority: TaskPriority;
}

export interface WeeklyStudyPoint {
  day: string;
  hours: number;
}

export interface QuizScorePoint {
  label: string;
  score: number;
}

export interface HeatmapDay {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeakTopic {
  topic: string;
  accuracy: number;
}

export interface DashboardStats {
  studyHours: number;
  studyHoursDelta: string;
  quizzesTaken: number;
  quizzesDelta: string;
  avgScore: number;
  avgScoreDelta: string;
  tasksDone: number;
  tasksDoneDelta: string;
  weeklyHours: WeeklyStudyPoint[];
  quizScores: QuizScorePoint[];
  heatmap: HeatmapDay[];
  weakTopics: WeakTopic[];
}

export interface UserSettings {
  provider: ModelProvider;
  modelName: string;
  temperature: number;
  language: LanguagePreference;
}
