import assert from "node:assert/strict";
import test from "node:test";
import { buildStudentContext } from "../context";

test("buildStudentContext includes recent tasks, quiz accuracy, and respects budget", () => {
  const now = Date.parse("2026-12-16T10:00:00Z");
  const { studentContext, usedMemories } = buildStudentContext(
    {
      profile: {
        name: "Zain",
        level: "Intermediate",
        goals: ["Pass AI exam"],
        language: "English",
        exams: [{ id: "e1", title: "AI Midterm", date: "2026-12-20" }],
        onboardingCompleted: true,
      },
      tasks: [
        {
          id: "t1",
          title: "Finish RAG notes",
          dueAt: "2026-12-14",
          priority: "high",
          createdAt: "2026-12-10T10:00:00Z",
          completedAt: "2026-12-14T15:00:00Z",
          source: "manual",
        },
      ],
      quizAttempts: [
        {
          id: "q1",
          topic: "Python Basics",
          difficulty: "Beginner",
          startedAt: "2026-12-12T10:00:00Z",
          finishedAt: "2026-12-12T10:05:00Z",
          score: 7,
          total: 10,
          durationSec: 300,
          questions: [],
        },
      ],
      memories: [
        {
          id: "m1",
          text: "Prefers Roman Urdu examples",
          type: "preference",
          createdAt: "2026-12-15T10:00:00Z",
        },
      ],
      chats: [],
      notes: [],
      flashcards: [],
      studySessions: [],
      schedule: [],
      activityLog: [],
      useMemory: true,
      nowMs: now,
    },
    "Python quiz score",
    11500
  );

  assert.equal(studentContext.profile?.name, "Zain");
  assert.equal(studentContext.tasks?.completed_recent.length, 1);
  assert.equal(studentContext.quizzes?.topic_accuracy["Python Basics"], 70);
  assert.ok(usedMemories.some((u) => u.kind === "quiz"));
  assert.ok(JSON.stringify(studentContext).length <= 11500);
});

test("buildStudentContext drops lower-priority sections when over small budget", () => {
  const now = Date.parse("2026-12-16T10:00:00Z");
  const { studentContext } = buildStudentContext(
    {
      profile: {
        name: "Zain",
        level: "Beginner",
        goals: [],
        language: "English",
        exams: [],
        onboardingCompleted: true,
      },
      tasks: [],
      quizAttempts: [],
      memories: Array.from({ length: 20 }, (_, i) => ({
        id: `m${i}`,
        text: "Long memory text ".repeat(30),
        type: "fact" as const,
        createdAt: "2026-12-15T10:00:00Z",
      })),
      chats: [],
      notes: [{ id: "n1", title: "Note 1", contentMd: "", tags: ["ai"], createdAt: "", updatedAt: "" }],
      flashcards: [],
      studySessions: [],
      schedule: [{ name: "LangChain", timing: "Sat 3-6 PM" }],
      activityLog: [],
      useMemory: true,
      nowMs: now,
    },
    "test",
    500
  );

  assert.equal(studentContext.schedule, undefined);
  assert.equal(studentContext.notes_index, undefined);
});
