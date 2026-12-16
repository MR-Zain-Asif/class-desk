"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLines } from "@/components/Skeletons";
import {
  askFromNoteChunks,
  extractImageOcr,
  extractNoteKeyTerms,
  generateNoteFlashcards,
  generateNoteMindMap,
  generateQuiz,
  rewriteNoteText,
  summarizeNotes,
  translateNoteText,
  type MindMapNode,
} from "@/lib/api";
import { useStudentStore } from "@/lib/store";
import type { Quiz } from "@/types";

type AiTab = "Summary" | "Key terms" | "Flashcards" | "Quiz" | "Mind map" | "Ask";
type SummaryMode = "short" | "detailed" | "bullets" | "eli5" | "exam_revision";

function MindMapSvg({ node }: { node: MindMapNode }) {
  const children = node.children.slice(0, 5);
  return (
    <svg viewBox="0 0 360 220" className="w-full rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]">
      {children.map((ch, idx) => {
        const y = 30 + idx * 40;
        return (
          <g key={idx}>
            <line x1="120" y1="110" x2="185" y2={y} stroke="#E8E8EA" strokeWidth="1.5" />
            <rect x="185" y={y - 13} width="160" height="26" rx="6" fill="#FFFFFF" stroke="#E8E8EA" />
            <text x="195" y={y + 4} className="fill-[#09090B] text-[10px] font-medium">
              {ch.label.slice(0, 22)}
            </text>
          </g>
        );
      })}
      <rect x="12" y="94" width="112" height="32" rx="8" fill="#EFF6FF" stroke="#2563EB" />
      <text x="20" y="114" className="fill-[#09090B] text-[11px] font-semibold">
        {node.label.slice(0, 16)}
      </text>
    </svg>
  );
}

export default function NotesPage() {
  const notes = useStudentStore((s) => s.notes);
  const createNote = useStudentStore((s) => s.createNote);
  const updateNote = useStudentStore((s) => s.updateNote);
  const deleteNote = useStudentStore((s) => s.deleteNote);
  const addFlashcards = useStudentStore((s) => s.addFlashcards);
  const addTask = useStudentStore((s) => s.addTask);

  const [activeId, setActiveId] = useState<string>(notes[0]?.id ?? "");
  const activeNote = notes.find((n) => n.id === activeId) ?? notes[0];

  const [aiTab, setAiTab] = useState<AiTab>("Summary");
  const [sumMode, setSumMode] = useState<SummaryMode>("bullets");
  const [sumLang, setSumLang] = useState("English");
  const [aiLoading, setAiLoading] = useState(false);

  const [summaryBullets, setSummaryBullets] = useState<string[]>([]);
  const [keyTerms, setKeyTerms] = useState<{ term: string; definition: string }[]>([]);
  const [cards, setCards] = useState<{ front: string; back: string }[]>([]);
  const [miniQuiz, setMiniQuiz] = useState<Quiz | null>(null);
  const [mindMap, setMindMap] = useState<MindMapNode | null>(null);
  const [askQuestion, setAskQuestion] = useState("");
  const [askAnswer, setAskAnswer] = useState<{ answer: string; citations: string[] } | null>(null);
  const [selectedText, setSelectedText] = useState("");
  const [copied, setCopied] = useState(false);

  const ensureNote = () => {
    if (activeNote) return activeNote;
    const created = createNote("Untitled Note", "", []);
    setActiveId(created.id);
    return created;
  };

  const runAiTab = async (tab: AiTab) => {
    setAiTab(tab);
    if (!activeNote || !activeNote.contentMd.trim()) return;
    setAiLoading(true);
    try {
      const content = activeNote.contentMd;
      if (tab === "Summary") {
        setSummaryBullets(await summarizeNotes(content, sumMode, sumLang));
      } else if (tab === "Key terms") {
        setKeyTerms(await extractNoteKeyTerms(content));
      } else if (tab === "Flashcards") {
        const res = await generateNoteFlashcards(content);
        setCards(res);
      } else if (tab === "Quiz") {
        setMiniQuiz(
          await generateQuiz({
            noteText: content,
            difficulty: "Beginner",
            count: 3,
          })
        );
      } else if (tab === "Mind map") {
        setMindMap(await generateNoteMindMap(content));
      }
    } catch {
      toast.error("Could not process notes right now");
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    const target = ensureNote();
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result ?? "");
        const base64 = dataUrl.split(",")[1] ?? "";
        if (!base64) return;
        setAiLoading(true);
        try {
          const text = await extractImageOcr(base64, file.type);
          updateNote(target.id, {
            title: file.name,
            contentMd: target.contentMd ? `${target.contentMd}\n\n${text}` : text,
          });
          toast.success("Extracted text from image");
        } catch {
          toast.error("Image OCR failed");
        } finally {
          setAiLoading(false);
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const txt = await file.text();
    updateNote(target.id, {
      title: file.name.replace(/\.[^.]+$/, ""),
      contentMd: txt.slice(0, 100000),
    });
    toast.success(`Imported ${file.name}`);
  };

  const handleSelectionAction = async (action: "explain" | "simplify" | "translate" | "flashcard" | "task") => {
    if (!selectedText.trim()) return;
    if (action === "task") {
      addTask(selectedText.slice(0, 100), null, "medium", "manual");
      toast.success("Added selection to Tasks");
      return;
    }
    if (action === "flashcard") {
      addFlashcards(activeNote?.title || "Notes", [
        { front: selectedText.slice(0, 80), back: selectedText },
      ]);
      toast.success("Created flashcard from selection");
      return;
    }
    setAiLoading(true);
    try {
      if (action === "translate") {
        const res = await translateNoteText(selectedText, "Roman Urdu");
        setSummaryBullets([res]);
        setAiTab("Summary");
      } else {
        const res = await rewriteNoteText(
          selectedText,
          action === "simplify" ? "ELI5 simple" : "clear explanation"
        );
        setSummaryBullets([res]);
        setAiTab("Summary");
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportMd = () => {
    if (!activeNote) return;
    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.contentMd}`], {
      type: "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeNote.title.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            Notes Workspace
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Autosaved markdown editor with AI summaries, flashcards, mind maps, and citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Upload</span>
            <input
              type="file"
              accept=".txt,.md,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFileUpload(f);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={handleExportMd}
            disabled={!activeNote}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Export MD</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!activeNote}
            className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-app)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          >
            PDF
          </button>
        </div>
      </div>

      {/* Three-pane workspace */}
      <div className="grid gap-4 lg:grid-cols-[200px_1fr_320px]">
        {/* Pane 1: Note List */}
        <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-3">
          <button
            type="button"
            onClick={() => {
              const n = createNote("Untitled Note", "", []);
              setActiveId(n.id);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>New note</span>
          </button>

          <ul className="mt-3 space-y-1">
            {notes.map((n) => (
              <li
                key={n.id}
                className={`group flex items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] ${
                  activeNote?.id === n.id
                    ? "bg-[var(--bg-selected)] font-medium text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(n.id)}
                  className="flex-1 truncate text-left"
                >
                  {n.title}
                </button>
                <button
                  type="button"
                  onClick={() => deleteNote(n.id)}
                  aria-label={`Delete ${n.title}`}
                  className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--error)]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Pane 2: Markdown Editor */}
        <div className="flex min-h-[480px] flex-col rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-4">
          {!activeNote ? (
            <EmptyState
              icon={FileText}
              title="No note selected"
              description="Create a new note or upload a .txt/.md file or image."
              action={
                <button
                  type="button"
                  onClick={() => setActiveId(createNote().id)}
                  className="rounded-[8px] bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-medium text-white"
                >
                  Create note
                </button>
              }
            />
          ) : (
            <>
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                aria-label="Note title"
                className="border-b border-[var(--border-hairline)] pb-2 text-[18px] font-semibold text-[var(--text-primary)] focus:outline-none"
              />

              {selectedText && (
                <div className="mt-2 flex flex-wrap items-center gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] p-1.5 text-[11px]">
                  <span className="px-1.5 text-[var(--text-muted)]">Selection:</span>
                  {(["explain", "simplify", "translate", "flashcard", "task"] as const).map(
                    (act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() => void handleSelectionAction(act)}
                        className="rounded-[6px] bg-[var(--bg-app)] px-2 py-0.5 font-medium capitalize text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-hairline)]"
                      >
                        {act}
                      </button>
                    )
                  )}
                </div>
              )}

              <textarea
                value={activeNote.contentMd}
                onChange={(e) =>
                  updateNote(activeNote.id, { contentMd: e.target.value })
                }
                onSelect={(e) => {
                  const target = e.currentTarget;
                  setSelectedText(
                    target.value.slice(target.selectionStart, target.selectionEnd)
                  );
                }}
                placeholder="Write markdown notes here... (highlight text for quick AI actions)"
                className="thin-scrollbar mt-3 flex-1 resize-none font-mono text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </>
          )}
        </div>

        {/* Pane 3: AI Panel */}
        <div className="flex flex-col rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-app)] p-4">
          <div className="flex flex-wrap gap-1 border-b border-[var(--border-hairline)] pb-2.5">
            {(["Summary", "Key terms", "Flashcards", "Quiz", "Mind map", "Ask"] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => void runAiTab(tab)}
                  className={`rounded-[6px] px-2 py-1 text-[11px] font-medium ${
                    aiTab === tab
                      ? "bg-[var(--accent-tint)] text-[var(--accent)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          <div className="thin-scrollbar mt-3 flex-1 space-y-3 overflow-y-auto">
            {aiTab === "Summary" && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  <select
                    value={sumMode}
                    onChange={(e) => setSumMode(e.target.value as SummaryMode)}
                    className="flex-1 rounded-[6px] border border-[var(--border-hairline)] px-2 py-1 text-[12px]"
                  >
                    <option value="bullets">Bullets</option>
                    <option value="short">Short</option>
                    <option value="detailed">Detailed</option>
                    <option value="eli5">ELI5</option>
                    <option value="exam_revision">Exam revision</option>
                  </select>
                  <select
                    value={sumLang}
                    onChange={(e) => setSumLang(e.target.value)}
                    className="rounded-[6px] border border-[var(--border-hairline)] px-2 py-1 text-[12px]"
                  >
                    <option value="English">English</option>
                    <option value="Roman Urdu">Roman Urdu</option>
                    <option value="Urdu">Urdu</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void runAiTab("Summary")}
                    disabled={aiLoading || !activeNote?.contentMd}
                    className="rounded-[6px] bg-[var(--accent)] px-2.5 py-1 text-[12px] font-medium text-white disabled:opacity-40"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                {aiLoading ? (
                  <SkeletonLines count={4} />
                ) : summaryBullets.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            summaryBullets.map((b) => `- ${b}`).join("\n")
                          );
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1500);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {copied ? <Check className="h-3 w-3 text-[var(--success)]" /> : <Copy className="h-3 w-3" />}
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <ul className="list-disc space-y-1.5 pl-4 text-[13px] text-[var(--text-primary)]">
                      {summaryBullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Click the sparkle button to summarize this note.
                  </p>
                )}
              </div>
            )}

            {aiTab === "Key terms" &&
              (aiLoading ? (
                <SkeletonLines count={4} />
              ) : (
                <dl className="divide-y divide-[var(--border-hairline)] text-[12px]">
                  {keyTerms.map((kt, i) => (
                    <div key={i} className="py-2">
                      <dt className="font-semibold text-[var(--text-primary)]">{kt.term}</dt>
                      <dd className="text-[var(--text-secondary)]">{kt.definition}</dd>
                    </div>
                  ))}
                </dl>
              ))}

            {aiTab === "Flashcards" &&
              (aiLoading ? (
                <SkeletonLines count={3} />
              ) : (
                <div className="space-y-2">
                  {cards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        addFlashcards(activeNote?.title || "Notes", cards);
                        toast.success(`Saved ${cards.length} flashcards`);
                      }}
                      className="w-full rounded-[8px] bg-[var(--accent)] py-1.5 text-[12px] font-medium text-white"
                    >
                      Save all to Flashcards
                    </button>
                  )}
                  {cards.map((c, i) => (
                    <div key={i} className="rounded-[8px] border border-[var(--border-hairline)] p-2.5 text-[12px]">
                      <div className="font-semibold text-[var(--text-primary)]">{c.front}</div>
                      <div className="mt-1 text-[var(--text-secondary)]">{c.back}</div>
                    </div>
                  ))}
                </div>
              ))}

            {aiTab === "Quiz" &&
              (aiLoading ? (
                <SkeletonLines count={3} />
              ) : miniQuiz ? (
                <div className="space-y-3 text-[12px]">
                  {miniQuiz.questions.map((q, i) => (
                    <div key={i} className="rounded-[8px] border border-[var(--border-hairline)] p-2.5">
                      <div className="font-semibold">{i + 1}. {q.question}</div>
                      <div className="mt-1 text-[var(--success)]">
                        Answer: {q.options[q.answer_index]}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null)}

            {aiTab === "Mind map" &&
              (aiLoading ? (
                <SkeletonLines count={3} />
              ) : mindMap ? (
                <MindMapSvg node={mindMap} />
              ) : null)}

            {aiTab === "Ask" && (
              <div className="space-y-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!askQuestion.trim() || !activeNote) return;
                    setAiLoading(true);
                    try {
                      const chunks = activeNote.contentMd
                        .split(/\n{2,}/)
                        .filter(Boolean)
                        .slice(0, 10)
                        .map((txt, i) => ({ id: `c${i + 1}`, text: txt }));
                      if (chunks.length === 0) return;
                      setAskAnswer(await askFromNoteChunks(askQuestion, chunks));
                    } catch {
                      toast.error("Could not answer from note");
                    } finally {
                      setAiLoading(false);
                    }
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={askQuestion}
                    onChange={(e) => setAskQuestion(e.target.value)}
                    placeholder="Ask about this note..."
                    className="flex-1 rounded-[8px] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px]"
                  />
                  <button
                    type="submit"
                    className="rounded-[8px] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white"
                  >
                    Ask
                  </button>
                </form>

                {aiLoading ? (
                  <SkeletonLines count={2} />
                ) : askAnswer ? (
                  <div className="space-y-2 text-[13px]">
                    <p className="text-[var(--text-primary)]">{askAnswer.answer}</p>
                    <div className="flex flex-wrap gap-1">
                      {askAnswer.citations.map((cid) => (
                        <span
                          key={cid}
                          className="rounded-full bg-[var(--accent-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
                        >
                          [{cid}]
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
