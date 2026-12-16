"use client";

import { useRef } from "react";
import { ArrowUp, Mic, MicOff, Paperclip, Square } from "lucide-react";

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  onAttach,
  onToggleVoice,
  isStreaming,
  isListening,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  onStop: () => void;
  onAttach: () => void;
  onToggleVoice: () => void;
  isStreaming: boolean;
  isListening: boolean;
  disabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    // Max ~8 lines (192px)
    el.style.height = `${Math.min(el.scrollHeight, 192)}px`;
  };

  const canSend = Boolean(value.trim()) && !disabled && !isStreaming;

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-6 pt-2">
      <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-2.5 shadow-sm transition-colors duration-150 hover:border-[#D4D4D8] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/15">
        <label htmlFor="chat-composer" className="sr-only">
          Message Student Helper
        </label>
        <textarea
          ref={textareaRef}
          id="chat-composer"
          rows={1}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            adjustHeight();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (canSend) {
                onSend();
                if (textareaRef.current) {
                  textareaRef.current.style.height = "auto";
                }
              }
            }
          }}
          placeholder="Ask anything about your classes, AI terms, or study plan..."
          disabled={disabled}
          className="thin-scrollbar max-h-[192px] w-full resize-none bg-transparent px-1.5 py-1 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onAttach}
            aria-label="Attach study notes"
            title="Attach file"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Paperclip className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                isListening
                  ? "bg-[var(--error)]/10 text-[var(--error)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Mic className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Square className="h-3 w-3 fill-current" strokeWidth={1.5} />
                <span>Stop generating</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={() => {
                  onSend();
                  if (textareaRef.current) {
                    textareaRef.current.style.height = "auto";
                  }
                }}
                aria-label="Send message"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 ${
                  canSend
                    ? "bg-[#09090B] text-white hover:opacity-90"
                    : "cursor-not-allowed bg-[#E4E4E7] text-[#A1A1AA]"
                }`}
              >
                <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[12px] text-[var(--text-muted)]">
        Enter to send, Shift+Enter for new line. AI can make mistakes.
      </p>
    </div>
  );
}
