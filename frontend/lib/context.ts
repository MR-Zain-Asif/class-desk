import MiniSearch from "minisearch";
import type {
  ActivityEvent,
  ChatThread,
  FlashcardSM2,
  MemoryItem,
  NoteRecord,
  QuizAttempt,
  ScheduleItem,
  StudentContextPayload,
  StudentProfile,
  StudySession,
  TaskRecord,
  UsedMemoryRef,
} from "../types";

export interface ContextBuilderInput {
  profile: StudentProfile;
  tasks: TaskRecord[];
  quizAttempts: QuizAttempt[];
  memories: MemoryItem[];
  chats: ChatThread[];
  notes: NoteRecord[];
  flashcards: FlashcardSM2[];
  studySessions: StudySession[];
  schedule: ScheduleItem[];
  activityLog: ActivityEvent[];
  useMemory: boolean;
  nowMs?: number;
}

export interface BuiltContextResult {
  studentContext: StudentContextPayload;
  usedMemories: UsedMemoryRef[];
}

function rankWithMiniSearch<T extends { id: string }>(
  items: T[],
  fields: string[],
  extractText: (item: T) => Record<string, string>,
  getDateStr: (item: T) => string,
  query: string,
  limit: number,
  nowMs: number
): T[] {
  if (items.length === 0) return [];
  if (!query.trim()) {
    return [...items]
      .sort((a, b) => Date.parse(getDateStr(b)) - Date.parse(getDateStr(a)))
      .slice(0, limit);
  }

  const ms = new MiniSearch({
    fields,
    storeFields: ["id"],
    searchOptions: { boost: { title: 2 }, fuzzy: 0.2, prefix: true },
  });

  const docs = items.map((item) => ({ id: item.id, ...extractText(item) }));
  ms.addAll(docs);

  const hits = ms.search(query);
  const scoreMap = new Map<string, number>();
  for (const h of hits) {
    scoreMap.set(String(h.id), h.score);
  }

  return [...items]
    .map((item) => {
      const textScore = scoreMap.get(item.id) ?? 0;
      const ageDays = Math.max(
        0,
        (nowMs - (Date.parse(getDateStr(item)) || nowMs)) / 86400000
      );
      const recencyBoost = 1 / (1 + ageDays / 7);
      return { item, combined: textScore * 2 + recencyBoost };
    })
    .sort((a, b) => b.combined - a.combined)
    .slice(0, limit)
    .map((x) => x.item);
}

export function buildStudentContext(
  input: ContextBuilderInput,
  latestMessage: string,
  budgetChars = 11500
): BuiltContextResult {
  const nowMs = input.nowMs ?? Date.now();
  const todayIso = new Date(nowMs).toISOString().slice(0, 10);
  const fourteenDaysAgo = nowMs - 14 * 86400000;
  const sevenDaysAgo = nowMs - 7 * 86400000;

  const usedMemories: UsedMemoryRef[] = [];

  // 1. Tasks: open, overdue, completed in last 14 days
  const openTasks = input.tasks.filter((t) => !t.completedAt);
  const overdueTasks = openTasks.filter(
    (t) => t.dueAt && Date.parse(t.dueAt) < nowMs - 86400000
  );
  const completedRecent = input.tasks.filter(
    (t) => t.completedAt && Date.parse(t.completedAt) >= fourteenDaysAgo
  );

  for (const t of completedRecent.slice(0, 2)) {
    usedMemories.push({
      kind: "task",
      label: `Task completed: ${t.title}`,
      href: "/tasks",
    });
  }

  // 2. Quizzes: last 10 attempts + per-topic accuracy + weak/strong
  const last10Quizzes = input.quizAttempts.slice(0, 10);
  const topicTotals: Record<string, { score: number; total: number }> = {};
  for (const q of input.quizAttempts) {
    const key = q.topic;
    if (!topicTotals[key]) topicTotals[key] = { score: 0, total: 0 };
    topicTotals[key].score += q.score;
    topicTotals[key].total += q.total;
  }

  const topicAccuracy: Record<string, number> = {};
  const weakTopics: string[] = [];
  const strongTopics: string[] = [];

  for (const [topic, agg] of Object.entries(topicTotals)) {
    const pct = Math.round((agg.score / Math.max(agg.total, 1)) * 100);
    topicAccuracy[topic] = pct;
    if (pct < 70) weakTopics.push(topic);
    else if (pct >= 85) strongTopics.push(topic);
  }

  for (const q of last10Quizzes.slice(0, 2)) {
    usedMemories.push({
      kind: "quiz",
      label: `Quiz: ${q.topic} ${q.score}/${q.total}`,
      href: "/quiz",
    });
  }

  // 3. 7-day activity digest
  const recentEvents = input.activityLog.filter(
    (e) => Date.parse(e.ts) >= sevenDaysAgo
  );
  const studyMinutes = input.studySessions
    .filter((s) => Date.parse(s.finishedAt) >= sevenDaysAgo && s.mode === "focus")
    .reduce((acc, s) => acc + s.minutes, 0);

  // 4. Top 5 memories & top 5 past chat summaries via MiniSearch
  const topMemories = input.useMemory
    ? rankWithMiniSearch(
        input.memories,
        ["text", "type"],
        (m) => ({ text: m.text, type: m.type }),
        (m) => m.createdAt,
        latestMessage,
        5,
        nowMs
      )
    : [];

  const chatsWithSummary = input.chats.filter((c) => c.summary);
  const topChats = input.useMemory
    ? rankWithMiniSearch(
        chatsWithSummary,
        ["title", "summary", "topics"],
        (c) => ({
          title: c.title,
          summary: c.summary?.summary ?? "",
          topics: (c.summary?.topics ?? []).join(" "),
        }),
        (c) => c.updatedAt,
        latestMessage,
        5,
        nowMs
      )
    : [];

  for (const c of topChats.slice(0, 2)) {
    usedMemories.push({
      kind: "chat",
      label: `Chat: ${c.title}`,
      href: "/memory",
    });
  }

  // 5. Flashcards due
  const dueCards = input.flashcards.filter(
    (f) => Date.parse(f.dueAt) <= nowMs
  );
  const weakDecks = Array.from(
    new Set(
      input.flashcards
        .filter((f) => f.easeFactor < 2.2 || f.repetition === 0)
        .map((f) => f.deck)
    )
  ).slice(0, 5);

  const payload: StudentContextPayload = {
    profile: {
      name: input.profile.name,
      level: input.profile.level,
      goals: input.profile.goals,
      language: input.profile.language,
      exams: input.profile.exams.map((e) => ({ title: e.title, date: e.date })),
    },
    today: {
      date: todayIso,
      timezone:
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : "UTC",
    },
    tasks: {
      open: openTasks.slice(0, 20).map((t) => ({
        title: t.title,
        dueAt: t.dueAt,
        priority: t.priority,
        createdAt: t.createdAt,
      })),
      overdue: overdueTasks.slice(0, 10).map((t) => ({
        title: t.title,
        dueAt: t.dueAt,
        priority: t.priority,
      })),
      completed_recent: completedRecent.slice(0, 15).map((t) => ({
        title: t.title,
        completedAt: t.completedAt,
      })),
    },
    quizzes: {
      attempts: last10Quizzes.map((q) => ({
        topic: q.topic,
        difficulty: q.difficulty,
        score: q.score,
        total: q.total,
        percent: Math.round((q.score / Math.max(q.total, 1)) * 100),
        finishedAt: q.finishedAt,
        durationSec: q.durationSec,
      })),
      topic_accuracy: topicAccuracy,
      weak_topics: weakTopics,
      strong_topics: strongTopics,
    },
    activity_digest: {
      tasks_created: recentEvents.filter((e) => e.type === "task_created").length,
      tasks_completed: recentEvents.filter((e) => e.type === "task_completed").length,
      quizzes_taken: recentEvents.filter((e) => e.type === "quiz_finished").length,
      study_minutes: studyMinutes,
      notes_created: recentEvents.filter((e) => e.type === "note_created").length,
      cards_reviewed: recentEvents.filter((e) => e.type === "card_reviewed").length,
      events: recentEvents.slice(0, 8).map((e) => `${e.type} (${e.ts.slice(0, 10)})`),
    },
    memories: topMemories.map((m) => ({
      id: m.id,
      text: m.text,
      createdAt: m.createdAt,
      type: m.type,
    })),
    chat_summaries: topChats.map((c) => ({
      title: c.title,
      date: c.updatedAt.slice(0, 10),
      topics: c.summary?.topics ?? [],
      summary: c.summary?.summary ?? "",
    })),
    notes_index: input.notes.slice(0, 20).map((n) => ({
      title: n.title,
      tags: n.tags,
    })),
    flashcards: {
      due_count: dueCards.length,
      weak_decks: weakDecks,
    },
    schedule: input.schedule.map((s) => ({ name: s.name, timing: s.timing })),
  };

  // Priority-based trimming if JSON exceeds budgetChars
  const dropOrder: (keyof StudentContextPayload)[] = [
    "schedule",
    "flashcards",
    "notes_index",
    "chat_summaries",
    "memories",
    "activity_digest",
    "quizzes",
    "tasks",
  ];
  for (const key of dropOrder) {
    if (JSON.stringify(payload).length <= budgetChars) break;
    delete payload[key];
  }

  return { studentContext: payload, usedMemories };
}
