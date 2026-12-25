"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Save,
  Unlock,
  X,
} from "lucide-react";
import type { CppUnit } from "@/lib/cpp-course";

interface CppCourseClientProps {
  units: CppUnit[];
  initialCompleted: number[];
  initialUnlocked: number[];
}

export function CppCourseClient({
  units,
  initialCompleted,
  initialUnlocked,
}: CppCourseClientProps) {
  const [completed, setCompleted] = useState<number[]>(initialCompleted);
  const [unlocked, setUnlocked] = useState<number[]>(initialUnlocked);
  const [selectedUnitNum, setSelectedUnitNum] = useState<number>(
    initialUnlocked[0] ?? 1
  );
  const [activeTab, setActiveTab] = useState<"notes" | "coding" | "mcq">("notes");
  const [activeTaskIdx, setActiveTaskIdx] = useState<number>(0);

  const [savedTasks, setSavedTasks] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showQuizResult, setShowQuizResult] = useState<Record<number, boolean>>({});
  const [hintOpen, setHintOpen] = useState<Record<string, boolean>>({});
  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>({});
  const [runOutputs, setRunOutputs] = useState<Record<string, string>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [isBrowserFs, setIsBrowserFs] = useState(false);

  const unit = units.find((u) => u.number === selectedUnitNum) ?? units[0];
  const isUnitUnlocked = unlocked.includes(unit.number);
  const isUnitCompleted = completed.includes(unit.number);
  const isCodingFullscreen = activeTab === "coding" && isUnitUnlocked;

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFs(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!isCodingFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isCodingFullscreen]);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsBrowserFs(true);
      } else {
        await document.exitFullscreen();
        setIsBrowserFs(false);
      }
    } catch {
      // Ignore if browser blocks fullscreen
    }
  };

  const currentTask = unit.codingTasks[activeTaskIdx] ?? unit.codingTasks[0];

  const savedCodingCount = unit.codingTasks.filter((t) => savedTasks[t.id]).length;
  const allCodingSaved = savedCodingCount === unit.codingTasks.length;
  const quizCompleted = Boolean(showQuizResult[unit.number]);
  const allQuizAnswered = unit.mcqs.every((q) => answers[q.id] !== undefined);
  const canUnlockNext = isUnitCompleted || (allCodingSaved && quizCompleted);

  const showBlockToast = (action: string) => {
    setClipboardNotice(
      `${action} is disabled in coding practice — type your solution manually.`
    );
    setTimeout(() => setClipboardNotice(null), 3000);
  };

  const selectUnit = (num: number) => {
    setSelectedUnitNum(num);
    setActiveTab("notes");
    setActiveTaskIdx(0);
    setClipboardNotice(null);
  };

  const runCpp = async (taskId: string, code: string) => {
    setRunningId(taskId);
    try {
      const res = await fetch("/api/compiler/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: "CPP", code, stdin: "" }),
      });
      const data = await res.json();
      setRunOutputs((prev) => ({
        ...prev,
        [taskId]: `[${data.status}] ${data.output}`,
      }));
    } finally {
      setRunningId(null);
    }
  };

  const handleSaveAndNextTask = () => {
    if (!currentTask) return;
    setSavedTasks((prev) => ({ ...prev, [currentTask.id]: true }));
    if (activeTaskIdx < unit.codingTasks.length - 1) {
      setActiveTaskIdx((i) => i + 1);
    } else {
      setActiveTab("mcq");
    }
  };

  const handleCompleteUnit = async () => {
    if (!canUnlockNext) return;
    setMarking(true);
    try {
      const res = await fetch("/api/cpp/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitNumber: unit.number }),
      });
      const data = await res.json();
      if (res.ok) {
        setCompleted(data.completedUnits);
        setUnlocked(data.unlockedUnits);
        const nextNum = unit.number + 1;
        if (nextNum <= 6 && data.unlockedUnits.includes(nextNum)) {
          selectUnit(nextNum);
        }
      }
    } finally {
      setMarking(false);
    }
  };

  const quizScore = unit.mcqs.reduce(
    (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <>
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Sidebar: 6 Units */}
      <aside className="space-y-2.5 lg:col-span-4">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>Course Units (Sequential)</span>
          <span className="text-emerald-700">
            {completed.length} / {units.length} Done
          </span>
        </div>

        {units.map((u) => {
          const isOpen = unlocked.includes(u.number);
          const isDone = completed.includes(u.number);
          const active = u.number === unit.number;
          return (
            <div
              key={u.number}
              className={`overflow-hidden rounded-xl border transition ${
                active
                  ? "border-slate-900 bg-white shadow-sm"
                  : isOpen
                  ? "border-slate-200 bg-white"
                  : "border-slate-200 bg-slate-100/80"
              }`}
            >
              <button
                type="button"
                disabled={!isOpen}
                onClick={() => isOpen && selectUnit(u.number)}
                className={`flex w-full items-start gap-3 p-4 text-left transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : isOpen
                    ? "text-slate-900 hover:bg-slate-50"
                    : "cursor-not-allowed text-slate-400"
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {isDone ? (
                    <CheckCircle2
                      className={`h-4 w-4 ${active ? "text-emerald-300" : "text-emerald-600"}`}
                    />
                  ) : isOpen ? (
                    <Unlock
                      className={`h-4 w-4 ${active ? "text-blue-300" : "text-blue-600"}`}
                    />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      active ? "text-blue-300" : "text-slate-500"
                    }`}
                  >
                    {u.code} · {u.codingTasks.length} code · {u.mcqs.length} MCQ
                  </div>
                  <div className="mt-0.5 text-sm font-bold leading-snug">
                    {u.title}
                  </div>
                  {!isOpen && (
                    <div className="mt-1 text-[11px] text-slate-400">
                      Complete Unit {u.number - 1} questions to unlock
                    </div>
                  )}
                </div>
              </button>
            </div>
          );
        })}
      </aside>

      {/* Right Workspace */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
        {!isUnitUnlocked ? (
          <div className="py-16 text-center">
            <Lock className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-xl font-bold text-slate-950">
              {unit.code} is locked
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Finish all coding exercises and the MCQ quiz of the previous unit
              to unlock {unit.code}.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Unit Header + Strict Completion Gate */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  {unit.code}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {unit.title}
                </h2>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium">
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      allCodingSaved
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Coding: {savedCodingCount}/{unit.codingTasks.length} saved
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      quizCompleted
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Quiz: {quizCompleted ? "Completed" : "Pending"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={!canUnlockNext || marking}
                onClick={handleCompleteUnit}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  isUnitCompleted
                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : canUnlockNext
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "cursor-not-allowed bg-slate-200 text-slate-500"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isUnitCompleted
                  ? "Unit Completed"
                  : marking
                  ? "Saving..."
                  : unit.number < 6
                  ? `Complete & Unlock Unit ${unit.number + 1}`
                  : "Complete Final Unit"}
              </button>
            </div>

            {/* Inner Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                {
                  id: "notes" as const,
                  label: "Notes",
                  icon: BookOpen,
                },
                {
                  id: "coding" as const,
                  label: `Coding (${savedCodingCount}/${unit.codingTasks.length})`,
                  icon: Code2,
                },
                {
                  id: "mcq" as const,
                  label: `Quiz (${unit.mcqs.length} MCQs)`,
                  icon: HelpCircle,
                },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Detailed Unit Notes & Runnable Examples */}
            {activeTab === "notes" && (
              <div className="space-y-5">
                {unit.chapters.map((topic, idx) => (
                  <article
                    key={topic.id}
                    className="space-y-4 rounded-xl border border-slate-200 bg-[#f8fafc] p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                          Topic {idx + 1}
                        </div>
                        <h3 className="mt-0.5 text-lg font-bold text-slate-950">
                          {topic.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-slate-600">
                          {topic.summary}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
                        ~{topic.readMin} min read
                      </span>
                    </div>

                    <ul className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                      {topic.notes.map((n, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {topic.codeTitle}
                      </div>
                      <pre className="overflow-x-auto rounded-lg bg-[#0d1117] p-4 font-mono text-xs leading-6 text-slate-100">
                        <code>{topic.codeExample}</code>
                      </pre>
                      {topic.codeOutput && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            Expected Output
                          </div>
                          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-emerald-900">
                            {topic.codeOutput}
                          </pre>
                        </div>
                      )}
                    </div>
                  </article>
                ))}

                <div className="flex justify-end border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab("coding")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Start Coding Exercises ({unit.codingTasks.length})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2 notice when coding fullscreen overlay is active */}
            {activeTab === "coding" && currentTask && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                Fullscreen coding mode is active. Click <strong>Exit Coding</strong> to return here.
              </div>
            )}

            {/* TAB 3: 10 MCQs */}
            {activeTab === "mcq" && (
              <div className="space-y-4">
                {showQuizResult[unit.number] && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    {unit.code} Quiz Score: {quizScore} / {unit.mcqs.length} (
                    {Math.round((quizScore / unit.mcqs.length) * 100)}%)
                    {allCodingSaved
                      ? " — All requirements complete! Click 'Complete & Unlock' above."
                      : ` — Save remaining coding questions (${savedCodingCount}/${unit.codingTasks.length}) to unlock the next unit.`}
                  </div>
                )}

                {unit.mcqs.map((q, idx) => {
                  const picked = answers[q.id];
                  const graded = Boolean(showQuizResult[unit.number]);
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4"
                    >
                      <div className="text-xs font-semibold text-slate-950">
                        Q{idx + 1}. {q.question}
                      </div>
                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oi) => {
                          const isSelected = picked === oi;
                          const isRight = oi === q.correctIndex;
                          let cls =
                            "border-slate-200 bg-white text-slate-700 hover:border-slate-400";
                          if (graded && isRight) {
                            cls =
                              "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800";
                          } else if (graded && isSelected && !isRight) {
                            cls = "border-red-400 bg-red-50 text-red-800";
                          } else if (isSelected) {
                            cls =
                              "border-slate-900 bg-slate-900 font-semibold text-white";
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: oi }))
                              }
                              className={`rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {graded && (
                        <div className="mt-2 text-[11px] text-slate-600">
                          <strong>Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Answered{" "}
                    {unit.mcqs.filter((q) => answers[q.id] !== undefined).length}{" "}
                    / {unit.mcqs.length}
                  </span>
                  <button
                    type="button"
                    disabled={!allQuizAnswered}
                    onClick={() =>
                      setShowQuizResult((prev) => ({
                        ...prev,
                        [unit.number]: true,
                      }))
                    }
                    className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    Submit &amp; Check Quiz
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>

    {/* TRUE FULL-SCREEN 50/50 CODING OVERLAY — rendered outside space-y-6 so top: 0 has zero gap */}
    {isCodingFullscreen && currentTask && (
      <div className="fixed inset-0 z-[100] flex flex-col bg-[#f8fafc] text-slate-900">
        {/* Compact Fullscreen Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              {unit.code}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {unit.codingTasks.map((t, idx) => {
                const isSaved = Boolean(savedTasks[t.id]);
                const isCurr = idx === activeTaskIdx;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTaskIdx(idx)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                      isCurr
                        ? "border-blue-600 bg-blue-600 text-white"
                        : isSaved
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {isSaved && <CheckCircle2 className="h-3 w-3" />}
                    Q{idx + 1}
                  </button>
                );
              })}
            </div>
            <span className="hidden rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 sm:inline">
              Copy / Paste disabled
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isBrowserFs ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" /> Normal
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" /> Fullscreen
                </>
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (document.fullscreenElement) {
                  await document.exitFullscreen().catch(() => {});
                  setIsBrowserFs(false);
                }
                setActiveTab("notes");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Exit Coding
            </button>
          </div>
        </div>

        {clipboardNotice && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {clipboardNotice}
          </div>
        )}

        {/* Full-height 50/50 Split */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
          {/* LEFT 50%: Scrollable Question Pane */}
          <div className="flex min-h-0 flex-col justify-between overflow-y-auto border-b border-slate-200 bg-white p-6 lg:border-b-0 lg:border-r">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-600">
                  Question {activeTaskIdx + 1} of {unit.codingTasks.length}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    currentTask.difficulty === "EASY"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {currentTask.difficulty}
                </span>
              </div>
              <h3 className="mt-2 text-2xl font-bold text-slate-950">
                {currentTask.title}
              </h3>
              <p className="mt-4 text-sm leading-7 text-slate-700">
                {currentTask.statement}
              </p>

              <div className="mt-6 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Sample Input
                  </div>
                  <div className="text-slate-900">{currentTask.sampleInput}</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Expected Output
                  </div>
                  <div className="font-semibold text-emerald-700">
                    {currentTask.sampleOutput}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() =>
                    setHintOpen((prev) => ({
                      ...prev,
                      [currentTask.id]: !prev[currentTask.id],
                    }))
                  }
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  {hintOpen[currentTask.id] ? "Hide Hint" : "Show Hint"}
                </button>
                {hintOpen[currentTask.id] && (
                  <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                    <strong>Hint:</strong> {currentTask.hint}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
              <button
                type="button"
                disabled={activeTaskIdx === 0}
                onClick={() => setActiveTaskIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <span className="text-xs text-slate-500">
                Saved: {savedCodingCount} / {unit.codingTasks.length}
              </span>
            </div>
          </div>

          {/* RIGHT 50%: Full-Height Dark C++ Compiler + Output */}
          <div className="flex min-h-0 flex-col bg-[#0d1117]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-4 py-2.5">
              <span className="font-mono text-xs font-semibold text-slate-300">
                main.cpp · C++ (GCC)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={runningId === currentTask.id}
                  onClick={() =>
                    runCpp(
                      currentTask.id,
                      codeDrafts[currentTask.id] ?? currentTask.starterCode
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {runningId === currentTask.id ? "Compiling..." : "Run C++"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndNextTask}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Save className="h-3.5 w-3.5" />
                  {activeTaskIdx < unit.codingTasks.length - 1
                    ? "Save & Next"
                    : "Save & Go to Quiz"}
                </button>
              </div>
            </div>

            {/* Full-height Anti-copy/paste Editor */}
            <textarea
              value={codeDrafts[currentTask.id] ?? currentTask.starterCode}
              onChange={(e) =>
                setCodeDrafts((prev) => ({
                  ...prev,
                  [currentTask.id]: e.target.value,
                }))
              }
              onCopy={(e) => {
                e.preventDefault();
                showBlockToast("Copy");
              }}
              onCut={(e) => {
                e.preventDefault();
                showBlockToast("Cut");
              }}
              onPaste={(e) => {
                e.preventDefault();
                showBlockToast("Paste");
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                showBlockToast("Right-click menu");
              }}
              onDrop={(e) => {
                e.preventDefault();
                showBlockToast("Drag & Drop");
              }}
              spellCheck={false}
              className="min-h-0 flex-1 resize-none bg-[#0d1117] p-5 font-mono text-[13px] leading-6 text-slate-100 outline-none"
            />

            {/* Bottom Console Output Drawer */}
            <div className="h-44 border-t border-slate-800 bg-[#0b0f14] p-4">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Console Output
              </div>
              <pre className="h-[115px] overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-emerald-300">
                {runOutputs[currentTask.id] ??
                  "// Click 'Run C++' to compile and see your output."}
              </pre>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
