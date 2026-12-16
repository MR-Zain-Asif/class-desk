"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  Bot,
  Calendar,
  CalendarClock,
  HelpCircle,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { AddCourseModal } from "@/components/AddCourseModal";
import { ChatMessage } from "@/components/ChatMessage";
import { Composer } from "@/components/Composer";
import { ContextPanel } from "@/components/ContextPanel";
import { SuggestionTile } from "@/components/SuggestionTile";
import {
  THREAD_STORAGE_KEY,
  createThreadId,
  loadThreads,
  streamChat,
  upsertThreadMessages,
} from "@/lib/api";
import type { ChatMessage as ChatMessageType, ChatThread } from "@/types";

const SUGGESTION_TILES = [
  {
    icon: Calendar,
    title: "Class schedule",
    description: "When is the LangChain class?",
    prompt: "When is the LangChain class?",
  },
  {
    icon: Bot,
    title: "Explain a concept",
    description: "What is an AI agent and how does it work?",
    prompt: "Explain what an agent is",
  },
  {
    icon: CalendarClock,
    title: "Make a study plan",
    description: "Plan 5 topics at 1.5 hours each.",
    prompt: "5 topics, 1.5 hours each",
  },
  {
    icon: HelpCircle,
    title: "Quiz me",
    description: "Test my knowledge of LangChain basics.",
    prompt: "Quiz me on LangChain",
  },
];

const FOLLOW_UPS = [
  "Give me an example",
  "Summarize in 3 bullets",
  "Quiz me on this",
];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function ChatPage() {
  const [threadId, setThreadId] = useState("");
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [recentThreads, setRecentThreads] = useState<ChatThread[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [contextOpen, setContextOpen] = useState(true);
  const [showJumpPill, setShowJumpPill] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [pendingCourseName, setPendingCourseName] = useState("");

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const msgSeqRef = useRef(0);

  useEffect(() => {
    void Promise.resolve().then(() => {
      const threads = loadThreads();
      setRecentThreads(threads);
      const saved = window.localStorage.getItem(THREAD_STORAGE_KEY);
      const id = saved || createThreadId();
      if (!saved) {
        window.localStorage.setItem(THREAD_STORAGE_KEY, id);
      }
      setThreadId(id);
      const existing = threads.find((t) => t.id === id);
      if (existing && existing.messages.length > 0) {
        setMessages(existing.messages);
      }
    });

    const onNewChat = () => {
      abortRef.current?.abort();
      const fresh =
        window.localStorage.getItem(THREAD_STORAGE_KEY) || createThreadId();
      setThreadId(fresh);
      setMessages([]);
      setError(null);
      setLastPrompt(null);
      setIsStreaming(false);
      userScrolledUpRef.current = false;
      setShowJumpPill(false);
    };

    const onSelectThread = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string }>).detail;
      if (!detail?.id) return;
      abortRef.current?.abort();
      const found = loadThreads().find((t) => t.id === detail.id);
      setThreadId(detail.id);
      setMessages(found?.messages ?? []);
      setError(null);
      setIsStreaming(false);
      userScrolledUpRef.current = false;
      setShowJumpPill(false);
    };

    window.addEventListener("student-helper:new-chat", onNewChat);
    window.addEventListener("student-helper:select-thread", onSelectThread);
    return () => {
      window.removeEventListener("student-helper:new-chat", onNewChat);
      window.removeEventListener("student-helper:select-thread", onSelectThread);
    };
  }, []);

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 80;
    userScrolledUpRef.current = scrolledUp;
    setShowJumpPill(scrolledUp);
  };

  const jumpToLatest = () => {
    userScrolledUpRef.current = false;
    setShowJumpPill(false);
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const persistMessages = useCallback(
    (tid: string, nextMessages: ChatMessageType[]) => {
      if (!tid || nextMessages.length === 0) return;
      const updated = upsertThreadMessages(tid, nextMessages);
      setRecentThreads(updated);
      window.dispatchEvent(new CustomEvent("student-helper:threads-updated"));
    },
    []
  );

  const sendMessage = useCallback(
    async (overrideText?: string, baseMessages?: ChatMessageType[]) => {
      const trimmed = (overrideText ?? input).trim();
      if (!trimmed || isStreaming || !threadId) return;

      // Open the Days & Time popup automatically if user asks to add a course without day/time
      const lower = trimmed.toLowerCase();
      const wantsAddCourse =
        (lower.includes("add") || lower.includes("shamil") || lower.includes("new")) &&
        lower.includes("course");
      const hasDayOrTime =
        /\b(mon|tue|wed|thu|fri|sat|sun|am|pm|\d{1,2}[:\-]\d{1,2})\b/i.test(trimmed);

      if (wantsAddCourse && !hasDayOrTime) {
        const cleaned = trimmed
          .replace(/\b(add|new|please|karo|kardo|kar\s*do|course|to|schedule|mein|me)\b/gi, "")
          .trim();
        setPendingCourseName(cleaned);
        setCourseModalOpen(true);
        if (!overrideText) setInput("");
        return;
      }

      setError(null);
      setLastPrompt(trimmed);
      userScrolledUpRef.current = false;
      setShowJumpPill(false);
      if (!overrideText) {
        setInput("");
      }

      msgSeqRef.current += 1;
      const seq = msgSeqRef.current;
      const nowIso = new Date().toISOString();

      const userMsg: ChatMessageType = {
        id: `user-${seq}`,
        role: "user",
        content: trimmed,
        createdAt: nowIso,
      };
      const assistantId = `assistant-${seq}`;
      const assistantMsg: ChatMessageType = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: nowIso,
        toolSteps: [],
        isStreaming: true,
        feedback: null,
      };

      const startList = [...(baseMessages ?? messages), userMsg, assistantMsg];
      setMessages(startList);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      let latestMessages = startList;

      try {
        await streamChat(
          threadId,
          trimmed,
          {
            onToken: (text) => {
              setMessages((prev) => {
                latestMessages = prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: m.content + text,
                        toolSteps: m.toolSteps?.map((s) => ({
                          ...s,
                          status: "done" as const,
                        })),
                      }
                    : m
                );
                return latestMessages;
              });
            },
            onToolCall: (name, args) => {
              setMessages((prev) => {
                latestMessages = prev.map((m) => {
                  if (m.id !== assistantId) return m;
                  const existing = m.toolSteps ?? [];
                  if (existing.some((s) => s.name === name && s.status === "running")) {
                    return m;
                  }
                  return {
                    ...m,
                    toolSteps: [
                      ...existing,
                      {
                        id: `${name}-${existing.length + 1}`,
                        name,
                        status: "running" as const,
                        input: args,
                      },
                    ],
                  };
                });
                return latestMessages;
              });
            },
            onError: (msg) => {
              setError(msg);
            },
            onDone: () => {
              setMessages((prev) => {
                latestMessages = prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        isStreaming: false,
                        toolSteps: m.toolSteps?.map((s) => ({
                          ...s,
                          status: "done" as const,
                        })),
                      }
                    : m
                );
                return latestMessages;
              });
            },
          },
          controller.signal
        );
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(
            err instanceof Error
              ? err.message
              : "Could not connect to the chat server."
          );
        }
      } finally {
        setMessages((prev) => {
          latestMessages = prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  isStreaming: false,
                  toolSteps: m.toolSteps?.map((s) => ({
                    ...s,
                    status: "done" as const,
                  })),
                }
              : m
          );
          return latestMessages;
        });
        setIsStreaming(false);
        persistMessages(threadId, latestMessages);
      }
    },
    [input, isStreaming, messages, persistMessages, threadId]
  );

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const idx = messages.findIndex((m) => m.id === lastUser.id);
    const trimmedHistory = messages.slice(0, idx);
    void sendMessage(lastUser.content, trimmedHistory);
  };

  const handleEditUserMessage = (id: string, nextContent: string) => {
    const idx = messages.findIndex((m) => m.id === id);
    if (idx < 0) return;
    const trimmedHistory = messages.slice(0, idx);
    void sendMessage(nextContent, trimmedHistory);
  };

  const handleFeedback = (id: string, value: "up" | "down") => {
    setMessages((prev) => {
      const next = prev.map((m) =>
        m.id === id ? { ...m, feedback: m.feedback === value ? null : value } : m
      );
      persistMessages(threadId, next);
      return next;
    });
    toast.success(value === "up" ? "Feedback recorded" : "Thanks for the feedback");
  };

  const toggleVoice = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error("Voice input is not supported in this browser");
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const lastMessage = messages[messages.length - 1];
  const showFollowUps =
    !isStreaming &&
    messages.length > 0 &&
    lastMessage?.role === "assistant" &&
    Boolean(lastMessage.content);

  return (
    <div className="flex h-full min-h-0">
      {/* Main borderless conversation column */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="thin-scrollbar flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-[720px] px-4 py-8">
            {messages.length === 0 ? (
              <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
                <h1 className="text-[28px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                  Good morning, Zain
                </h1>
                <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
                  Ask about class timings, AI concepts, study plans, or practice quizzes.
                </p>

                <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTION_TILES.map((tile) => (
                    <SuggestionTile
                      key={tile.title}
                      icon={tile.icon}
                      title={tile.title}
                      description={tile.description}
                      disabled={isStreaming || !threadId}
                      onClick={() => void sendMessage(tile.prompt)}
                    />
                  ))}
                </div>

                {recentThreads.length > 0 && (
                  <div className="mt-8 w-full">
                    <div className="mb-2 text-left text-[12px] font-medium text-[var(--text-muted)]">
                      Recent chats
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {recentThreads.slice(0, 3).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            try {
                              window.localStorage.setItem(THREAD_STORAGE_KEY, t.id);
                            } catch {
                              // Ignore
                            }
                            window.dispatchEvent(
                              new CustomEvent("student-helper:select-thread", {
                                detail: { id: t.id },
                              })
                            );
                          }}
                          className="flex items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-3 py-2 text-left text-[12px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                          <span className="truncate">{t.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg) => (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    onRegenerate={
                      msg.id === lastMessage?.id && msg.role === "assistant"
                        ? handleRegenerate
                        : undefined
                    }
                    onEditUserMessage={handleEditUserMessage}
                    onFeedback={handleFeedback}
                  />
                ))}

                {showFollowUps && (
                  <div className="flex flex-wrap gap-2 pl-10">
                    {FOLLOW_UPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendMessage(chip)}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-center justify-between gap-3 rounded-[8px] border border-[var(--error)]/30 bg-[var(--error)]/10 px-3.5 py-2.5 text-[13px] text-[var(--error)]"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{error}</span>
                </span>
                {lastPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastPrompt)}
                    className="shrink-0 font-medium text-[var(--accent)] hover:underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Jump to latest pill */}
        {showJumpPill && (
          <div className="pointer-events-none absolute bottom-32 left-0 right-0 flex justify-center">
            <button
              type="button"
              onClick={jumpToLatest}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Jump to latest</span>
            </button>
          </div>
        )}

        {/* Hidden file input for attach */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            void file.text().then((txt) => {
              setInput((prev) =>
                prev ? `${prev}\n\n[Attached ${file.name}]\n${txt.slice(0, 1200)}` : `[Attached ${file.name}]\n${txt.slice(0, 1200)}`
              );
              toast.success(`Attached ${file.name}`);
            });
            e.target.value = "";
          }}
        />

        <Composer
          value={input}
          onChange={setInput}
          onSend={() => void sendMessage()}
          onStop={() => {
            abortRef.current?.abort();
            setIsStreaming(false);
          }}
          onAttach={() => fileInputRef.current?.click()}
          onToggleVoice={toggleVoice}
          isStreaming={isStreaming}
          isListening={isListening}
          disabled={!threadId}
        />
      </div>

      {/* Collapsible right context panel */}
      <ContextPanel
        open={contextOpen}
        onToggle={() => setContextOpen((prev) => !prev)}
      />

      <AddCourseModal
        key={pendingCourseName || "chat-add-course"}
        open={courseModalOpen}
        initialCourseName={pendingCourseName}
        onClose={() => setCourseModalOpen(false)}
        onAdded={(name, timing) => {
          msgSeqRef.current += 1;
          const seq = msgSeqRef.current;
          const nowIso = new Date().toISOString();
          const confirmMsg: ChatMessageType = {
            id: `assistant-${seq}`,
            role: "assistant",
            createdAt: nowIso,
            content: `Added **${name}** (${timing}) to your schedule and created a prep task in **Tasks**.`,
            toolSteps: [
              {
                id: "add-course-modal",
                name: "add_course",
                status: "done",
                input: { course_name: name, timing },
                output: `Added ${name} (${timing}) + prep task`,
              },
            ],
          };
          setMessages((prev) => {
            const next = [...prev, confirmMsg];
            persistMessages(threadId, next);
            return next;
          });
        }}
      />
    </div>
  );
}
