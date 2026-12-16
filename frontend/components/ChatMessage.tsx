"use client";

import { useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  Bot,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FilePlus2,
  Layers,
  Pencil,
  RotateCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import { ToolSteps } from "@/components/ToolSteps";
import type { ChatMessage as ChatMessageType } from "@/types";

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="my-3 overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
        <span>{language || "text"}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[var(--success)]" strokeWidth={1.5} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" strokeWidth={1.5} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={oneLight}
        customStyle={{
          margin: 0,
          padding: "12px",
          fontSize: "12px",
          background: "#FAFAFA",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

export function ChatMessage({
  message,
  onRegenerate,
  onEditUserMessage,
  onFeedback,
  onSaveToNotes,
  onMakeFlashcards,
}: {
  message: ChatMessageType;
  onRegenerate?: () => void;
  onEditUserMessage?: (id: string, nextContent: string) => void;
  onFeedback?: (id: string, value: "up" | "down") => void;
  onSaveToNotes?: (content: string) => void;
  onMakeFlashcards?: (content: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [memOpen, setMemOpen] = useState(false);

  const isUser = message.role === "user";
  const timestamp = formatTime(message.createdAt);

  const copyMessage = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  if (isUser) {
    return (
      <div className="group flex flex-col items-end">
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) {
                onEditUserMessage?.(message.id, draft.trim());
                setEditing(false);
              }
            }}
            className="w-full max-w-[82%] space-y-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-3"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              className="w-full resize-none rounded-[8px] border border-[var(--border-hairline)] px-3 py-2 text-[14px] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(false);
                }}
                className="rounded-[8px] border border-[var(--border-hairline)] px-2.5 py-1 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[8px] bg-[var(--accent)] px-2.5 py-1 text-[12px] font-medium text-white"
              >
                Save &amp; resend
              </button>
            </div>
          </form>
        ) : (
          <div className="max-w-[82%] rounded-[12px] bg-[#F4F4F5] px-4 py-2.5 text-[14px] text-[#09090B]">
            <div className="whitespace-pre-wrap break-words">{message.content}</div>
          </div>
        )}

        <div className="mt-1 flex items-center gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          {timestamp && (
            <span className="text-[11px] text-[var(--text-muted)]">
              {timestamp}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setDraft(message.content);
              setEditing(true);
            }}
            aria-label="Edit message"
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3">
      <div
        aria-hidden="true"
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-primary)]"
      >
        <Bot className="h-4 w-4" strokeWidth={1.5} />
      </div>

      <div className="min-w-0 flex-1">
        {message.toolSteps && message.toolSteps.length > 0 && (
          <ToolSteps steps={message.toolSteps} />
        )}

        <div
          aria-live={message.isStreaming ? "polite" : undefined}
          className="text-[14px] leading-relaxed text-[var(--text-primary)]"
        >
          {message.content ? (
            <div className="prose prose-sm max-w-none prose-headings:font-semibold prose-headings:tracking-[-0.01em] prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-table:border-collapse prose-th:border prose-th:border-[var(--border-hairline)] prose-th:bg-[var(--bg-sidebar)] prose-th:px-3 prose-th:py-1.5 prose-td:border prose-td:border-[var(--border-hairline)] prose-td:px-3 prose-td:py-1.5">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const text = String(children).replace(/\n$/, "");
                    if (match) {
                      return <CodeBlock language={match[1]} code={text} />;
                    }
                    return (
                      <code
                        className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text-primary)]"
                        {...props}
                      >
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : null}

          {message.isStreaming && !message.content && (
            <span className="mr-1.5 text-[13px] text-[var(--text-muted)]">
              Thinking
            </span>
          )}
          {message.isStreaming && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[var(--accent)] align-middle"
            />
          )}
        </div>

        {/* Used memory collapsible row */}
        {!message.isStreaming &&
          message.usedMemories &&
          message.usedMemories.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setMemOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                <Brain className="h-3 w-3 text-[var(--accent)]" strokeWidth={1.5} />
                <span>Used memory ({message.usedMemories.length})</span>
                {memOpen ? (
                  <ChevronDown className="h-3 w-3" strokeWidth={1.5} />
                ) : (
                  <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
                )}
              </button>

              {memOpen && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {message.usedMemories.map((ref, idx) => (
                    <Link
                      key={idx}
                      href={ref.href}
                      className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      {ref.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

        {!message.isStreaming && message.content && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            {timestamp && (
              <span className="mr-1 text-[11px] text-[var(--text-muted)]">
                {timestamp}
              </span>
            )}
            <button
              type="button"
              onClick={() => void copyMessage()}
              aria-label="Copy response"
              title="Copy"
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.5} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
            </button>
            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                aria-label="Regenerate response"
                title="Regenerate"
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <RotateCw className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onFeedback?.(message.id, "up")}
              aria-label="Thumbs up"
              className={`rounded p-1 hover:bg-[var(--bg-hover)] ${
                message.feedback === "up"
                  ? "text-[var(--accent)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onFeedback?.(message.id, "down")}
              aria-label="Thumbs down"
              className={`rounded p-1 hover:bg-[var(--bg-hover)] ${
                message.feedback === "down"
                  ? "text-[var(--error)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            {onSaveToNotes && (
              <button
                type="button"
                onClick={() => onSaveToNotes(message.content)}
                aria-label="Save to notes"
                title="Save to notes"
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
            {onMakeFlashcards && (
              <button
                type="button"
                onClick={() => onMakeFlashcards(message.content)}
                aria-label="Make flashcards"
                title="Make flashcards"
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
