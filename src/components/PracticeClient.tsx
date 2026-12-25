"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Maximize2,
  Minimize2,
  Play,
  Search,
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
  results: {
    testCaseId: string;
    isHidden: boolean;
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
  }[];
}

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
  const [codeMap, setCodeMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const p of problems) {
      map[`${p.id}:JAVASCRIPT`] = p.starterJs;
      map[`${p.id}:PYTHON`] = p.starterPy;
      map[`${p.id}:CPP`] = p.starterCpp;
      map[`${p.id}:JAVA`] = p.starterJava;
    }
    return map;
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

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
  const code = codeMap[key] ?? getStarter(problem, language);

  const handleRun = async () => {
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, language, code }),
      });
      const data = await res.json();
      setResult(data);
      if (data.status === "ACCEPTED" && !solvedIds.includes(problem.id)) {
        setSolvedIds((prev) => [...prev, problem.id]);
      }
    } finally {
      setRunning(false);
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

        {/* Clean Full-Width SDE Sheet Problem List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-12 px-4 py-3">#</th>
                  <th className="px-4 py-3">Problem</th>
                  <th className="px-4 py-3">Topic</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProblems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-sm text-slate-500"
                    >
                      No problems match your filters. Try clearing search or
                      topic filters.
                    </td>
                  </tr>
                ) : (
                  filteredProblems.map((p) => {
                    const globalIdx = problems.findIndex((x) => x.id === p.id) + 1;
                    const solved = solvedIds.includes(p.id);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => openProblem(p.id)}
                        className="cursor-pointer transition hover:bg-blue-50/40"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-400">
                          {globalIdx}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-950">
                            {p.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {p.testCases.length} public · {p.hiddenCount ?? 0} hidden test cases
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {p.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${diffBadge(
                              p.difficulty
                            )}`}
                          >
                            {p.difficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {solved ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Solved
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              Unsolved
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openProblem(p.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600"
                          >
                            <Code2 className="h-3.5 w-3.5" />
                            Solve
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* TRUE FULL-SCREEN 50/50 SPLIT — Question (Left) | Compiler & Output (Right) */}
      {isEditorOpen && problem && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-[#f8fafc] text-slate-900">
          {/* Compact Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={closeEditor}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Problem List
              </button>
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                #{currentIndex + 1}
              </span>
              <span className="max-w-[260px] truncate text-sm font-bold text-slate-950 sm:max-w-md">
                {problem.title}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${diffBadge(
                  problem.difficulty
                )}`}
              >
                {problem.difficulty}
              </span>
              {solvedIds.includes(problem.id) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Solved
                </span>
              )}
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-1.5 text-xs font-semibold text-slate-100 outline-none focus:border-blue-500"
                  >
                    <option value="JAVASCRIPT">JavaScript (Node VM)</option>
                    <option value="PYTHON">Python 3</option>
                    <option value="CPP">C++ (GCC)</option>
                    <option value="JAVA">Java 21</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {running ? "Evaluating..." : "Run & Submit"}
                </button>
              </div>

              <textarea
                value={code}
                onChange={(e) =>
                  setCodeMap((prev) => ({ ...prev, [key]: e.target.value }))
                }
                spellCheck={false}
                className="min-h-0 flex-1 resize-none bg-[#0d1117] p-5 font-mono text-[13px] leading-6 text-slate-100 outline-none"
              />

              {/* Bottom Output & Test Results Drawer */}
              <div className="h-56 overflow-y-auto border-t border-slate-800 bg-[#0b0f14] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Execution Output
                  </span>
                  {result && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        result.status === "ACCEPTED"
                          ? "bg-emerald-950 text-emerald-300"
                          : result.status === "QUEUED"
                          ? "bg-blue-950 text-blue-300"
                          : "bg-red-950 text-red-300"
                      }`}
                    >
                      {result.status} · {result.runtimeMs}ms
                    </span>
                  )}
                </div>

                {!result ? (
                  <p className="font-mono text-xs text-slate-500">
                    // Click &apos;Run &amp; Submit&apos; to run your solution against public &amp; hidden test cases.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <pre className="whitespace-pre-wrap rounded-lg bg-[#0d1117] p-3 font-mono text-xs text-slate-200 ring-1 ring-slate-800">
                      {result.output}
                    </pre>
                    {result.results?.length > 0 && (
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
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
