"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Terminal,
  X,
  XCircle,
} from "lucide-react";
import type { Difficulty, Language, Problem } from "@/lib/types";

interface PublicProblem extends Problem {
  hiddenCount?: number;
}

interface PracticeClientProps {
  problems: PublicProblem[];
  initialProblemId?: string;
  initialSolvedIds?: string[];
}

function getStarter(p: PublicProblem, lang: Language): string {
  switch (lang) {
    case "PYTHON":
      return p.starterPy;
    case "CPP":
      return p.starterCpp;
    case "JAVA":
      return p.starterJava;
    case "JAVASCRIPT":
    default:
      return p.starterJs;
  }
}

interface RunResult {
  status: string;
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  output: string;
  dryRun?: boolean;
  results?: {
    testCaseId: string;
    isHidden: boolean;
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
  }[];
}

const DRAFT_STORAGE_KEY = "codesoch_sde_drafts_v1";

export function PracticeClient({
  problems,
  initialProblemId,
  initialSolvedIds = [],
}: PracticeClientProps) {
  const initialMatch = initialProblemId
    ? problems.find((p) => p.id === initialProblemId)
    : undefined;
  const [selectedId, setSelectedId] = useState<string>(
    initialMatch?.id ?? problems[0]?.id ?? ""
  );
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(Boolean(initialMatch));
  const [isBrowserFs, setIsBrowserFs] = useState<boolean>(false);
  const [solvedIds, setSolvedIds] = useState<string[]>(initialSolvedIds);
  const [language, setLanguage] = useState<Language>("JAVASCRIPT");
  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [diffFilter, setDiffFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "SOLVED" | "TODO">("ALL");
  const [search, setSearch] = useState("");

  // Default editor is EMPTY; drafts are auto-saved & restored from localStorage
  const [codeMap, setCodeMap] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [savedAt, setSavedAt] = useState<string>("");

  // Track last compiled/scored code so scoring strictly uses run/submitted code
  const [lastRunCodeMap, setLastRunCodeMap] = useState<Record<string, string>>({});
  const [customStdin, setCustomStdin] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"cases" | "console" | "stdin">("cases");
  const [fontSize, setFontSize] = useState<number>(13);

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [consoleOutput, setConsoleOutput] = useState<string>("");
  const [consoleStatus, setConsoleStatus] = useState<string>("");

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  // Hydrate auto-saved drafts from localStorage on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === "object") {
          setCodeMap(parsed);
        }
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Auto-save drafts immediately (debounced 200ms) whenever code changes
  useEffect(() => {
    if (!hydrated) return;
    setSaveStatus("saving");
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(codeMap));
        setSaveStatus("saved");
        setSavedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      } catch {
        setSaveStatus("idle");
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [codeMap, hydrated]);

  useEffect(() => {
    const onFsChange = () => setIsBrowserFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    if (!isEditorOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isEditorOpen]);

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

  const openProblem = (id: string) => {
    setSelectedId(id);
    setResult(null);
    setConsoleOutput("");
    setConsoleStatus("");
    setActiveTab("cases");
    setIsEditorOpen(true);
  };

  const closeEditor = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsBrowserFs(false);
    }
    setIsEditorOpen(false);
  };

  const topics = useMemo(
    () => ["ALL", ...Array.from(new Set(problems.map((p) => p.category)))],
    [problems]
  );

  const filteredProblems = useMemo(() => {
    return problems.filter((p) => {
      if (topicFilter !== "ALL" && p.category !== topicFilter) return false;
      if (diffFilter !== "ALL" && p.difficulty !== diffFilter) return false;
      const isSolved = solvedIds.includes(p.id);
      if (statusFilter === "SOLVED" && !isSolved) return false;
      if (statusFilter === "TODO" && isSolved) return false;
      if (
        search.trim() &&
        !p.title.toLowerCase().includes(search.toLowerCase()) &&
        !p.category.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [problems, topicFilter, diffFilter, statusFilter, search, solvedIds]);

  const currentIndex = problems.findIndex((p) => p.id === selectedId);
  const problem = problems[currentIndex >= 0 ? currentIndex : 0];
  const key = `${problem.id}:${language}`;
  const code = codeMap[key] ?? "";
  const isDirtySinceRun =
    code.trim().length > 0 && lastRunCodeMap[key] !== code;
  const lineCount = Math.max(1, code.split("\n").length);

  const updateCode = (next: string) => {
    setCodeMap((prev) => ({ ...prev, [key]: next }));
  };

  // Run Code (Dry run — does NOT affect official score / solved status)
  const handleRunOnly = async () => {
    if (!code.trim()) {
      setActiveTab("console");
      setConsoleStatus("EMPTY");
      setConsoleOutput("Editor is empty. Write your solution first before running.");
      return;
    }

    setRunning(true);
    setResult(null);
    setConsoleOutput("");
    setConsoleStatus("");

    try {
      if (language === "JAVASCRIPT") {
        // Test against public + hidden cases WITHOUT recording a scored submission
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            problemId: problem.id,
            language,
            code,
            dryRun: true,
          }),
        });
        const data = await res.json();
        setResult(data);
        setConsoleStatus(data.status ?? "DONE");
        setConsoleOutput(data.output ?? "");
        setLastRunCodeMap((prev) => ({ ...prev, [key]: code }));
        setActiveTab("cases");
      } else {
        // Compile & execute Python / C++ / Java live via /api/compiler/run (Wandbox)
        const res = await fetch("/api/compiler/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language, code, stdin: customStdin }),
        });
        const data = await res.json();
        setConsoleStatus(data.status ?? "DONE");
        setConsoleOutput(data.output ?? data.error ?? "No output.");
        setLastRunCodeMap((prev) => ({ ...prev, [key]: code }));
        setActiveTab("console");
      }
    } catch {
      setConsoleStatus("ERROR");
      setConsoleOutput("Compiler request failed. Please try again.");
      setActiveTab("console");
    } finally {
      setRunning(false);
    }
  };

  // Official Submit & Score (uses the compiled/evaluated code to record score)
  const handleSubmitScore = async () => {
    if (!code.trim()) {
      setActiveTab("console");
      setConsoleStatus("EMPTY");
      setConsoleOutput("Write your solution before submitting for score.");
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, language, code }),
      });
      const data = await res.json();
      setResult(data);
      setConsoleStatus(data.status ?? "DONE");
      setConsoleOutput(data.output ?? "");
      setLastRunCodeMap((prev) => ({ ...prev, [key]: code }));
      setActiveTab(data.results?.length ? "cases" : "console");
      if (data.status === "ACCEPTED" && !solvedIds.includes(problem.id)) {
        setSolvedIds((prev) => [...prev, problem.id]);
      }
    } catch {
      setConsoleStatus("ERROR");
      setConsoleOutput("Submission failed. Please try again.");
      setActiveTab("console");
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter => Run Code
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void handleRunOnly();
      return;
    }
    // Tab => insert 2 spaces
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.substring(0, start) + "  " + code.substring(end);
      updateCode(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const diffBadge = (d: Difficulty) =>
    d === "EASY"
      ? "bg-emerald-50 text-emerald-700"
      : d === "MEDIUM"
      ? "bg-amber-50 text-amber-700"
      : "bg-red-50 text-red-700";

  const solvedPct = problems.length
    ? Math.round((solvedIds.length / problems.length) * 100)
    : 0;

  return (
    <>
      <div className="space-y-5">
        {/* Progress & Filter Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search problems or topics..."
                  className="w-56 rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-blue-600"
                />
              </div>
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600"
              >
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t === "ALL" ? "All Topics" : t}
                  </option>
                ))}
              </select>
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600"
              >
                <option value="ALL">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | "SOLVED" | "TODO")
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600"
              >
                <option value="ALL">All Status</option>
                <option value="SOLVED">Solved</option>
                <option value="TODO">Unsolved</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden w-32 overflow-hidden rounded-full bg-slate-100 sm:block">
                <div
                  className="h-2 rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${solvedPct}%` }}
                />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Solved: {solvedIds.length} / {problems.length} ({solvedPct}%)
              </span>
            </div>
          </div>
        </div>

        {/* Full SDE Sheet Problem List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-12 px-4 py-3">#</th>
                  <th className="w-20 px-3 py-3">Status</th>
                  <th className="px-4 py-3">Problem</th>
                  <th className="px-4 py-3">Topic</th>
                  <th className="w-28 px-4 py-3">Difficulty</th>
                  <th className="w-32 px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProblems.map((p) => {
                  const idx = problems.findIndex((item) => item.id === p.id);
                  const isSolved = solvedIds.includes(p.id);
                  const hasDraft = Boolean(
                    codeMap[`${p.id}:JAVASCRIPT`]?.trim() ||
                      codeMap[`${p.id}:PYTHON`]?.trim() ||
                      codeMap[`${p.id}:CPP`]?.trim() ||
                      codeMap[`${p.id}:JAVA`]?.trim()
                  );
                  return (
                    <tr
                      key={p.id}
                      onClick={() => openProblem(p.id)}
                      className="cursor-pointer transition hover:bg-blue-50/50"
                    >
                      <td className="px-4 py-3.5 font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3.5">
                        {isSolved ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Done
                          </span>
                        ) : hasDraft ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                            Draft
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                            Todo
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {p.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {p.testCases.length} public + {p.hiddenCount ?? 0} hidden test cases
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${diffBadge(
                            p.difficulty
                          )}`}
                        >
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openProblem(p.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-blue-600"
                        >
                          <Code2 className="h-3.5 w-3.5" /> Solve
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredProblems.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-xs text-slate-500"
                    >
                      No problems match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* FULLSCREEN 50/50 SPLIT IDE MODAL */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white">
                #{currentIndex + 1}
              </span>
              <span className="truncate text-sm font-bold text-slate-900">
                {problem.title}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${diffBadge(
                  problem.difficulty
                )}`}
              >
                {problem.difficulty}
              </span>
              {solvedIds.includes(problem.id) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Solved
                </span>
              )}
              <span className="hidden items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-600 md:inline-flex">
                {saveStatus === "saving" ? (
                  <>
                    <Save className="h-3 w-3 animate-pulse text-blue-600" /> Saving draft...
                  </>
                ) : (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    {savedAt ? `Auto-saved ${savedAt}` : "Auto-save ready"}
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={() => openProblem(problems[currentIndex - 1].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={currentIndex >= problems.length - 1}
                onClick={() => openProblem(problems[currentIndex + 1].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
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
                onClick={closeEditor}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                title="Exit Fullscreen IDE"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 50/50 Full-Height Split */}
          <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
            {/* LEFT 50%: Scrollable Question Statement */}
            <div className="flex min-h-0 flex-col justify-between overflow-y-auto border-b border-slate-200 bg-white p-6 lg:border-b-0 lg:border-r">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-600">
                    {problem.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    Problem {currentIndex + 1} of {problems.length}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-slate-950">
                  {problem.title}
                </h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
                  {problem.description}
                </p>

                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Constraints
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-slate-700">
                    {problem.constraints}
                  </pre>
                </div>

                <div className="mt-6 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Public Test Cases ({problem.testCases.length}) +{" "}
                    {problem.hiddenCount ?? 0} Hidden
                  </div>
                  {problem.testCases.map((tc, i) => (
                    <div
                      key={tc.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs"
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Case #{i + 1}
                      </div>
                      <div className="mt-1 text-slate-900">
                        Input: {tc.input}
                      </div>
                      <div className="mt-0.5 font-semibold text-emerald-700">
                        Expected: {tc.expected}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
                <span>
                  Solved: {solvedIds.length} / {problems.length}
                </span>
                <button
                  type="button"
                  onClick={closeEditor}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Back to SDE Sheet
                </button>
              </div>
            </div>

            {/* RIGHT 50%: Full-Height Dark Compiler + Output */}
            <div className="flex min-h-0 flex-col bg-[#0d1117]">
              {/* IDE Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-3 py-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value as Language);
                      setResult(null);
                      setConsoleOutput("");
                    }}
                    className="rounded-lg border border-slate-700 bg-[#0d1117] px-2.5 py-1.5 text-xs font-semibold text-slate-100 outline-none focus:border-blue-500"
                  >
                    <option value="JAVASCRIPT">JavaScript (Auto-Graded)</option>
                    <option value="PYTHON">Python 3 (Live Run)</option>
                    <option value="CPP">C++ (Live Run)</option>
                    <option value="JAVA">Java 21 (Live Run)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => updateCode(getStarter(problem, language))}
                    title="Optional: load starter function signature"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0d1117] px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white"
                  >
                    <Sparkles className="h-3 w-3 text-blue-400" />
                    Signature
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCode("")}
                    title="Clear editor"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0d1117] px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:border-red-500/60 hover:text-red-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Clear
                  </button>
                  <div className="hidden items-center rounded-md border border-slate-700 bg-[#0d1117] text-[11px] text-slate-300 sm:flex">
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.max(11, f - 1))}
                      className="px-2 py-1 hover:text-white"
                      title="Decrease font size"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.min(20, f + 1))}
                      className="border-l border-slate-700 px-2 py-1 hover:text-white"
                      title="Increase font size"
                    >
                      A+
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRunOnly}
                    disabled={running || submitting}
                    title="Run code without affecting score (Ctrl+Enter)"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                    {running ? "Running..." : "Run"}
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitScore}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? "Scoring..." : "Submit & Score"}
                  </button>
                </div>
              </div>

              {isDirtySinceRun && (
                <div className="border-b border-amber-500/20 bg-amber-950/40 px-4 py-1 text-[11px] text-amber-300">
                  Draft auto-saved. Scoring uses only compiled &amp; submitted code — click{" "}
                  <strong>Run</strong> or <strong>Submit &amp; Score</strong> to evaluate changes.
                </div>
              )}

              {/* Editor with Line Number Gutter */}
              <div className="flex min-h-0 flex-1 overflow-hidden bg-[#0d1117]">
                <div
                  ref={gutterRef}
                  aria-hidden="true"
                  style={{ fontSize: `${fontSize}px`, lineHeight: "1.65" }}
                  className="select-none overflow-hidden border-r border-slate-800/80 bg-[#0b0f14] px-3 py-4 text-right font-mono text-slate-600"
                >
                  {Array.from({ length: lineCount }).map((_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => updateCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onScroll={syncScroll}
                  spellCheck={false}
                  style={{ fontSize: `${fontSize}px`, lineHeight: "1.65" }}
                  placeholder={
                    language === "JAVASCRIPT"
                      ? "// Write your JavaScript solution here (auto-saved instantly).\n// Tip: define function solve(...) for auto-grading, or click 'Signature' above.\n// Press Ctrl+Enter to Run."
                      : `// Write your ${language} solution here (auto-saved instantly).\n// Press Ctrl+Enter to compile & run live with custom stdin.`
                  }
                  className="min-h-0 flex-1 resize-none bg-[#0d1117] px-4 py-4 font-mono text-slate-100 placeholder:text-slate-600 outline-none"
                />
              </div>

              {/* Bottom Drawer with Tabs: Test Cases | Console | Custom Input */}
              <div className="flex h-56 flex-col border-t border-slate-800 bg-[#0b0f14]">
                <div className="flex items-center justify-between border-b border-slate-800 px-3">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ["cases", "Test Cases"],
                        ["console", "Console Output"],
                        ["stdin", "Custom Input (stdin)"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id)}
                        className={`border-b-2 px-3 py-2 text-[11px] font-semibold transition ${
                          activeTab === id
                            ? "border-blue-500 text-white"
                            : "border-transparent text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {(result || consoleStatus) && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        (result?.status ?? consoleStatus) === "ACCEPTED" ||
                        consoleStatus === "SUCCESS"
                          ? "bg-emerald-950 text-emerald-300"
                          : (result?.status ?? consoleStatus) === "QUEUED"
                          ? "bg-blue-950 text-blue-300"
                          : "bg-red-950 text-red-300"
                      }`}
                    >
                      {result?.dryRun ? "DRY RUN · " : ""}
                      {result?.status ?? consoleStatus}
                      {result ? ` · ${result.runtimeMs}ms` : ""}
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-3.5">
                  {activeTab === "stdin" && (
                    <textarea
                      value={customStdin}
                      onChange={(e) => setCustomStdin(e.target.value)}
                      placeholder="Enter custom input (stdin) for Python / C++ / Java live execution..."
                      className="h-full w-full resize-none rounded-lg border border-slate-800 bg-[#0d1117] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 outline-none focus:border-blue-500"
                    />
                  )}

                  {activeTab === "console" && (
                    <pre className="whitespace-pre-wrap rounded-lg bg-[#0d1117] p-3 font-mono text-xs text-slate-200 ring-1 ring-slate-800">
                      {consoleOutput ||
                        "// Output will appear here after you click Run (Ctrl+Enter) or Submit & Score."}
                    </pre>
                  )}

                  {activeTab === "cases" && (
                    <>
                      {!result ? (
                        <p className="font-mono text-xs text-slate-500">
                          // Click &apos;Run&apos; (Ctrl+Enter) to test your code without recording a score, or &apos;Submit &amp; Score&apos; to evaluate officially.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          <pre className="whitespace-pre-wrap rounded-lg bg-[#0d1117] p-2.5 font-mono text-xs text-slate-200 ring-1 ring-slate-800">
                            {result.output}
                          </pre>
                          {result.results && result.results.length > 0 && (
                            <div className="grid gap-2 sm:grid-cols-2">
                              {result.results.map((r, i) => (
                                <div
                                  key={r.testCaseId}
                                  className={`flex items-center justify-between rounded-lg border px-3 py-1.5 font-mono text-xs ${
                                    r.passed
                                      ? "border-emerald-800 bg-emerald-950/60 text-emerald-300"
                                      : "border-red-800 bg-red-950/60 text-red-300"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5">
                                    {r.passed ? (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                      <XCircle className="h-3.5 w-3.5" />
                                    )}
                                    Case #{i + 1} {r.isHidden ? "(Hidden)" : ""}
                                  </span>
                                  <span>{r.passed ? "PASS" : `Got ${r.actual}`}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
