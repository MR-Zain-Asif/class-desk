"use client";

import { useState } from "react";
import { CalendarClock, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { PlanTimeline } from "@/components/PlanTimeline";
import { SkeletonCard } from "@/components/Skeletons";
import { createTask, generateStudyPlan } from "@/lib/api";
import type { StudyPlan } from "@/types";

export default function PlanPage() {
  const [topicInput, setTopicInput] = useState("");
  const [topics, setTopics] = useState<string[]>(["LangChain", "RAG", "FastAPI"]);
  const [hoursPerTopic, setHoursPerTopic] = useState(2);
  const [deadline, setDeadline] = useState("");
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingTasks, setSavingTasks] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addTopic = () => {
    const trimmed = topicInput.trim();
    if (!trimmed) return;
    if (!topics.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTopics((prev) => [...prev, trimmed]);
    }
    setTopicInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topics.length === 0 || loading) return;

    setLoading(true);
    setError(null);
    try {
      const deadlineNote = deadline ? ` Target deadline: ${deadline}.` : "";
      const prompt = `Create a study plan for these topics: ${topics.join(", ")}. Allocate ${hoursPerTopic} hours per topic.${deadlineNote}`;
      const result = await generateStudyPlan(prompt);
      setPlan(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate study plan."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToTasks = async () => {
    if (!plan || savingTasks) return;
    setSavingTasks(true);
    try {
      await Promise.all(
        plan.topics.map((topic) =>
          createTask(`Study ${topic} (${plan.hours_per_topic}h)`, deadline || undefined)
        )
      );
      toast.success(`Saved ${plan.topics.length} study tasks`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save tasks to backend"
      );
    } finally {
      setSavingTasks(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          Study Plan
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Configure your topics, hours per topic, and target deadline.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left: Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="h-fit space-y-5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-5 print:hidden"
        >
          <div>
            <label
              htmlFor="plan-topic-input"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Topics
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="plan-topic-input"
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTopic();
                  }
                }}
                placeholder="Add topic..."
                disabled={loading}
                className="flex-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
              />
              <button
                type="button"
                onClick={addTopic}
                disabled={!topicInput.trim() || loading}
                aria-label="Add topic"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {topics.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {topics.map((topic) => (
                  <span
                    key={topic}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-primary)]"
                  >
                    <span>{topic}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setTopics((prev) => prev.filter((t) => t !== topic))
                      }
                      aria-label={`Remove ${topic}`}
                      className="text-[var(--text-muted)] hover:text-[var(--error)]"
                    >
                      <X className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="hours-slider"
                className="text-[13px] font-medium text-[var(--text-primary)]"
              >
                Hours per topic
              </label>
              <input
                type="number"
                min={0.5}
                max={10}
                step={0.5}
                aria-label="Hours per topic numeric"
                value={hoursPerTopic}
                onChange={(e) =>
                  setHoursPerTopic(Math.max(0.5, Number(e.target.value) || 0.5))
                }
                className="tabular-nums w-16 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2 py-1 text-right text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <input
              id="hours-slider"
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={hoursPerTopic}
              onChange={(e) => setHoursPerTopic(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="plan-deadline"
              className="block text-[13px] font-medium text-[var(--text-primary)]"
            >
              Target deadline (optional)
            </label>
            <input
              id="plan-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading || topics.length === 0}
            className="w-full rounded-[8px] bg-[var(--accent)] px-4 py-2 text-[14px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
          >
            {loading ? "Generating..." : "Generate study plan"}
          </button>
        </form>

        {/* Right: Result Timeline */}
        <div>
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 p-4 text-[13px] text-[var(--error)]"
            >
              {error}
            </div>
          )}

          {loading ? (
            <SkeletonCard />
          ) : plan ? (
            <PlanTimeline
              plan={plan}
              deadline={deadline}
              onSaveToTasks={() => void handleSaveToTasks()}
              savingTasks={savingTasks}
            />
          ) : (
            <EmptyState
              icon={CalendarClock}
              title="No study plan generated"
              description="Adjust your topics and hours on the left, then generate a structured timeline."
            />
          )}
        </div>
      </div>
    </div>
  );
}
