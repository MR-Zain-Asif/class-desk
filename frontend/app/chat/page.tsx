"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  extractMemoryCandidates,
  generateNoteFlashcards,
  getContextForQuery,
  streamChat,
  summarizeChatThread,
} from "@/lib/api";
import { useStudentStore } from "@/lib/store";
import type { ChatMessage as ChatMessageType, ChatMode } from "@/types";

const MODES: ChatMode[] = [
  "Tutor",
  "Homework helper",
  "Exam prep",
  "ELI5",
  "Roman Urdu",
];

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
    description: "What is Agentic AI and how does it work?",
    prompt: "Explain what Agentic AI is",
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
  const router = useRouter();
  const chats = useStudentStore((s) => s.chats);
  const activeChatId = useStudentStore((s) => s.activeChatId);
  const profile = useStudentStore((s) => s.profile);
  const notes = useStudentStore((s) => s.notes);
  const settings = useStudentStore((s) => s.settings);
  const setActiveChat = useStudentStore((s) => s.setActiveChat);
  const setChatMessages = useStudentStore((s) => s.setChatMessages);
  const setChatSummary = useStudentStore((s) => s.setChatSummary);
  const applyClientAction = useStudentStore((s) => s.applyClientAction);
  const addMemory = useStudentStore((s) => s.addMemory);
  const createNote = useStudentStore((s) => s.createNote);
  const addFlashcards = useStudentStore((s) => s.addFlashcards);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? chats[0];
  const messages = activeChat?.messages ?? [];

  const [mode, setMode] = useState<ChatMode>("Tutor");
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
    if (!userScrolledUpRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, isStreaming]);

  // Auto-summarize & extract memories on 10-min idle or >=20 messages
  useEffect(() => {
    if (!activeChat || activeChat.messages.length < 4 || activeChat.summary) return;
    const runBg = async () => {
      try {
        const simple = activeChat.messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));
        const sum = await summarizeChatThread(simple);
        setChatSummary(activeChat.id, sum);
        const candidates = await extractMemoryCandidates(simple);
        for (const c of candidates.slice(0, 2)) {
          toast(`Remember this? "${c.text}"`, {
            action: {
              label: "Save",
              onClick: () => addMemory(c.text, c.type, activeChat.id),
            },
          });
        }
      } catch {
        // Silent background fail
      }
    };

    if (activeChat.messages.length >= 20) {
      void runBg();
      return;
    }

    const timer = window.setTimeout(() => void runBg(), 10 * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [activeChat, addMemory, setChatSummary]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    const up = dist > 80;
    userScrolledUpRef.current = up;
    setShowJumpPill(up);
  };

  const handleSlashCommand = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed.startsWith("/")) return trimmed;
    const [cmd, ...rest] = trimmed.split(" ");
    const arg = rest.join(" ").trim();
    switch (cmd.toLowerCase()) {
      case "/quiz":
        router.push("/quiz");
        return null;
      case "/plan":
        router.push("/planner");
        return null;
      case "/flashcards":
        router.push("/flashcards");
        return null;
      case "/summarize":
        return arg ? `Summarize this concisely: ${arg}` : "Summarize our discussion so far.";
      case "/remember":
        if (arg) {
          addMemory(arg, "fact", activeChatId);
          toast.success(`Saved memory: "${arg}"`);
        }
        return null;
      case "/forget":
        router.push("/memory");
        return null;
      default:
        return trimmed;
    }
  };

  const injectNoteMentions = (text: string): string => {
    return text.replace(/@note:([^\s]+)/gi, (match, titlePart: string) => {
      const found = notes.find((n) =>
        n.title.toLowerCase().includes(titlePart.toLowerCase())
      );
      if (!found) return match;
      return `[Note: ${found.title}]\n${found.contentMd.slice(0, 2000)}`;
    });
  };

  const sendMessage = useCallback(
    async (overrideText?: string, baseMessages?: ChatMessageType[]) => {
      const rawText = (overrideText ?? input).trim();
      if (!rawText || isStreaming || !activeChatId) return;

      const afterSlash = handleSlashCommand(rawText);
      if (!overrideText) setInput("");
      if (!afterSlash) return;

      // Course add popup trigger if day/time omitted
      const lower = afterSlash.toLowerCase();
      const wantsAddCourse =
        (lower.includes("add") || lower.includes("shamil") || lower.includes("new")) &&
        lower.includes("course");
      const hasDayOrTime =
        /\b(mon|tue|wed|thu|fri|sat|sun|am|pm|\d{1,2}[:\-]\d{1,2})\b/i.test(
          afterSlash
        );
      if (wantsAddCourse && !hasDayOrTime) {
        const cleaned = afterSlash
          .replace(/\b(add|new|please|karo|kardo|course|to|schedule|mein)\b/gi, "")
          .trim();
        setPendingCourseName(cleaned);
        setCourseModalOpen(true);
        return;
      }

      const finalPrompt = injectNoteMentions(afterSlash);
      setError(null);
      setLastPrompt(rawText);
      userScrolledUpRef.current = false;
      setShowJumpPill(false);

      msgSeqRef.current += 1;
      const seq = msgSeqRef.current;
      const nowIso = new Date().toISOString();

      const { studentContext, usedMemories } = getContextForQuery(finalPrompt);

      const userMsg: ChatMessageType = {
        id: `u_${seq}_${Date.now()}`,
        role: "user",
        content: rawText,
        createdAt: nowIso,
      };
      const assistantId = `a_${seq}_${Date.now()}`;
      const assistantMsg: ChatMessageType = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: nowIso,
        toolSteps: [],
        usedMemories: usedMemories.length > 0 ? usedMemories : undefined,
        isStreaming: true,
        feedback: null,
      };

      const startList = [...(baseMessages ?? messages), userMsg, assistantMsg];
      setChatMessages(activeChatId, startList);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let latest = startList;

      const historyPayload = (baseMessages ?? messages)
        .filter((m) => m.content.trim().length > 0)
        .map((m) => ({ role: m.role, content: m.content }));

      try {
        await streamChat(
          activeChatId,
          finalPrompt,
          {
            onToken: (text) => {
              latest = latest.map((m) =>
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
              setChatMessages(activeChatId, latest);
            },
            onToolCall: (name, args) => {
              latest = latest.map((m) => {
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
              setChatMessages(activeChatId, latest);
            },
            onClientAction: (action) => {
              const applied = applyClientAction(action);
              if (applied) {
                toast.success(applied.label, {
                  action: { label: "Undo", onClick: applied.undo },
                });
              }
            },
            onError: (msg) => setError(msg),
            onDone: () => {
              latest = latest.map((m) =>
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
              setChatMessages(activeChatId, latest);
            },
          },
          {
            signal: controller.signal,
            history: historyPayload,
            mode,
            language: mode === "Roman Urdu" ? "Roman Urdu" : settings.language,
            studentContext,
          }
        );
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(
            err instanceof Error
              ? err.message
              : "Could not reach the AI service."
          );
        }
      } finally {
        latest = latest.map((m) =>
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
        setChatMessages(activeChatId, latest);
        setIsStreaming(false);
      }
    },
    [
      activeChatId,
      applyClientAction,
      input,
      isStreaming,
      messages,
      mode,
      notes,
      setChatMessages,
      settings.language,
    ]
  );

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
      const t = event.results[0]?.[0]?.transcript ?? "";
      if (t) setInput((prev) => (prev ? `${prev} ${t}` : t));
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
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Mode switcher bar */}
        <div className="flex items-center justify-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-app)] px-4 py-1.5 overflow-x-auto">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-medium transition-colors duration-150 ${
                mode === m
                  ? "bg-[var(--accent-tint)] text-[var(--accent)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="thin-scrollbar flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-[720px] px-4 py-8">
            {messages.length === 0 ? (
              <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Good day, {profile.name || "Student"}
                </h1>
                <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
                  Try slash commands (<code className="text-[12px]">/quiz</code>,{" "}
                  <code className="text-[12px]">/plan</code>,{" "}
                  <code className="text-[12px]">/remember</code>) or{" "}
                  <code className="text-[12px]">@note:title</code>.
                </p>

                <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTION_TILES.map((tile) => (
                    <SuggestionTile
                      key={tile.title}
                      icon={tile.icon}
                      title={tile.title}
                      description={tile.description}
                      disabled={isStreaming}
                      onClick={() => void sendMessage(tile.prompt)}
                    />
                  ))}
                </div>

                {chats.filter((c) => c.id !== activeChatId).length > 0 && (
                  <div className="mt-8 w-full">
                    <div className="mb-2 text-left text-[12px] font-medium text-[var(--text-muted)]">
                      Recent chats
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {chats
                        .filter((c) => c.id !== activeChatId)
                        .slice(0, 3)
                        .map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setActiveChat(c.id)}
                            className="flex items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-3 py-2 text-left text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                          >
                            <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                            <span className="truncate">{c.title}</span>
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
                        ? () => {
                            const lastU = [...messages]
                              .reverse()
                              .find((m) => m.role === "user");
                            if (!lastU) return;
                            const idx = messages.findIndex((m) => m.id === lastU.id);
                            void sendMessage(lastU.content, messages.slice(0, idx));
                          }
                        : undefined
                    }
                    onEditUserMessage={(id, nextContent) => {
                      const idx = messages.findIndex((m) => m.id === id);
                      if (idx >= 0) void sendMessage(nextContent, messages.slice(0, idx));
                    }}
                    onFeedback={(id, val) => {
                      setChatMessages(
                        activeChatId,
                        messages.map((m) =>
                          m.id === id
                            ? { ...m, feedback: m.feedback === val ? null : val }
                            : m
                        )
                      );
                    }}
                    onSaveToNotes={(content) => {
                      createNote("Chat Note", content, ["chat"]);
                      toast.success("Saved to Notes");
                    }}
                    onMakeFlashcards={(content) => {
                      void generateNoteFlashcards(content)
                        .then((cards) => {
                          addFlashcards("From Chat", cards);
                          toast.success(`Created ${cards.length} flashcards`);
                        })
                        .catch(() => toast.error("Could not generate flashcards"));
                    }}
                  />
                ))}

                {showFollowUps && (
                  <div className="flex flex-wrap gap-2 pl-10">
                    {FOLLOW_UPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendMessage(chip)}
                        className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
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

        {showJumpPill && (
          <div className="pointer-events-none absolute bottom-32 left-0 right-0 flex justify-center">
            <button
              type="button"
              onClick={() => {
                userScrolledUpRef.current = false;
                setShowJumpPill(false);
                bottomRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-hover)]"
            >
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Jump to latest</span>
            </button>
          </div>
        )}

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
                prev
                  ? `${prev}\n\n[Attached ${file.name}]\n${txt.slice(0, 1200)}`
                  : `[Attached ${file.name}]\n${txt.slice(0, 1200)}`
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
        />
      </div>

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
          const confirmMsg: ChatMessageType = {
            id: `a_course_${Date.now()}`,
            role: "assistant",
            createdAt: new Date().toISOString(),
            content: `Added **${name}** (${timing}) to your schedule and created a prep task in **Tasks**.`,
          };
          setChatMessages(activeChatId, [...messages, confirmMsg]);
        }}
      />
    </div>
  );
}
