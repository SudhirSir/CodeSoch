"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Maximize2,
  Play,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  exitExamFullscreen,
  requestExamFullscreen,
  runEnvironmentScan,
  type EnvironmentScanResult,
} from "@/lib/anticheat";
import { CodeEditor } from "./CodeEditor";
import { ProctorGuard } from "./ProctorGuard";
import type {
  ExamAttempt,
  ExamConfig,
  Language,
  Problem,
  ProctorViolation,
  ViolationSeverity,
  ViolationType,
} from "@/lib/types";

interface ExamArenaClientProps {
  exam: ExamConfig;
  problems: (Problem & { hiddenCount?: number })[];
  initialAttempt: ExamAttempt;
  initialViolations: ProctorViolation[];
}

export function ExamArenaClient({
  exam,
  problems,
  initialAttempt,
  initialViolations,
}: ExamArenaClientProps) {
  const [attempt, setAttempt] = useState<ExamAttempt>(initialAttempt);
  const [violations, setViolations] = useState<ProctorViolation[]>(initialViolations);
  const [started, setStarted] = useState(false);
  const [pledged, setPledged] = useState(false);
  const [scan, setScan] = useState<EnvironmentScanResult | null>(null);
  const [selectedProbId, setSelectedProbId] = useState(problems[0]?.id ?? "");
  const [language, setLanguage] = useState<Language>("JAVASCRIPT");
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
  const [output, setOutput] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMin * 60);

  const isFinalized =
    attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED";

  useEffect(() => {
    setScan(runEnvironmentScan());
  }, []);

  // Countdown timer when exam active
  useEffect(() => {
    if (!started || isFinalized) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          handleFinalSubmit("TIME_EXPIRED");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, isFinalized]);

  const handleViolation = async (payload: {
    type: ViolationType;
    severity: ViolationSeverity;
    message: string;
    metadata?: Record<string, unknown>;
    countAsStrike: boolean;
  }) => {
    try {
      const res = await fetch(`/api/exams/${exam.id}/violations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          ...payload,
        }),
      });
      const data = await res.json();
      if (data.violation) {
        setViolations((prev) => [data.violation, ...prev]);
      }
      if (data.attempt) {
        setAttempt(data.attempt);
      }
      if (data.autoSubmitted) {
        await exitExamFullscreen();
      }
    } catch {
      // Keep UI responsive
    }
  };

  const handleStartExam = async () => {
    if (exam.requireFullscreen) {
      await requestExamFullscreen();
    }
    setStarted(true);
  };

  const handleFinalSubmit = async (reason: "MANUAL" | "TIME_EXPIRED" = "MANUAL") => {
    const res = await fetch(`/api/exams/${exam.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId: attempt.id, reason }),
    });
    const data = await res.json();
    if (data.attempt) {
      setAttempt(data.attempt);
    }
    await exitExamFullscreen();
  };

  const problem = problems.find((p) => p.id === selectedProbId) ?? problems[0];
  const key = `${problem?.id}:${language}`;
  const code = codeMap[key] ?? problem?.starterJs ?? "";

  const handleRun = async () => {
    if (!problem) return;
    setRunning(true);
    setOutput(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: problem.id,
          language,
          code,
          attemptId: attempt.id,
        }),
      });
      const data = await res.json();
      setOutput(
        `[${data.status}] ${data.output} (${data.passedCases}/${data.totalCases} passed, ${data.runtimeMs}ms)`
      );
      if (data.status === "ACCEPTED") {
        setAttempt((prev) => ({
          ...prev,
          score: Math.min(prev.maxScore, Math.max(prev.score, prev.score + 50)),
        }));
      }
    } finally {
      setRunning(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  // Finalized summary screen
  if (isFinalized) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-surface-700 bg-surface-900 p-8 text-center shadow-2xl">
          <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
              attempt.status === "AUTO_SUBMITTED"
                ? "bg-red-500/15 text-red-400"
                : "bg-emerald-500/15 text-emerald-400"
            }`}
          >
            {attempt.status === "AUTO_SUBMITTED" ? (
              <ShieldAlert className="h-7 w-7" />
            ) : (
              <CheckCircle2 className="h-7 w-7" />
            )}
          </div>
          <h1 className="text-2xl font-bold text-white">
            {attempt.status === "AUTO_SUBMITTED"
              ? "Exam Auto-Submitted by Proctor"
              : "Exam Submitted Successfully"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {attempt.status === "AUTO_SUBMITTED"
              ? `Your attempt for "${exam.title}" was locked and submitted after reaching the anti-cheat strike limit or time limit.`
              : `Your answers for "${exam.title}" have been securely recorded for faculty evaluation.`}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-surface-800 bg-surface-950 p-4">
              <div className="text-xs text-slate-400">Score</div>
              <div className="mt-1 text-xl font-bold text-white">
                {attempt.score}/{attempt.maxScore}
              </div>
            </div>
            <div className="rounded-xl border border-surface-800 bg-surface-950 p-4">
              <div className="text-xs text-slate-400">Strikes</div>
              <div className="mt-1 text-xl font-bold text-amber-300">
                {attempt.strikes}/{exam.maxStrikes}
              </div>
            </div>
            <div className="rounded-xl border border-surface-800 bg-surface-950 p-4">
              <div className="text-xs text-slate-400">Risk Score</div>
              <div className="mt-1 text-xl font-bold text-red-300">
                {attempt.riskScore}/100
              </div>
            </div>
          </div>

          <Link
            href="/student"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Student Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Pre-exam environment readiness check
  if (!started) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link
          href="/student"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>

        <div className="rounded-2xl border border-surface-700 bg-surface-900 p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600/20 text-brand-400 ring-1 ring-brand-500/30">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                {exam.courseCode} · Pre-Exam Security Check
              </span>
              <h1 className="text-2xl font-bold text-white">{exam.title}</h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-400">{exam.description}</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              {
                label: "Fullscreen Lock",
                status: exam.requireFullscreen ? "Enforced" : "Optional",
                ok: true,
              },
              {
                label: "Tab & Window Shift Guard",
                status: `Active (Max ${exam.maxStrikes} strikes)`,
                ok: true,
              },
              {
                label: "Extension Injection Scan",
                status:
                  scan?.extensionsSuspected.length === 0
                    ? "No suspicious extensions found"
                    : `${scan?.extensionsSuspected.length ?? 0} alert(s) detected`,
                ok: (scan?.extensionsSuspected.length ?? 0) === 0,
              },
              {
                label: "Single Monitor Check",
                status: scan?.multiMonitorDetected
                  ? "Secondary display detected!"
                  : "Single display verified",
                ok: !scan?.multiMonitorDetected,
              },
              {
                label: "Copy / Paste / DevTools",
                status: exam.blockCopyPaste ? "Blocked & Logged" : "Monitored",
                ok: true,
              },
              {
                label: "Screen-Share Guard",
                status: "In-page capture blocked",
                ok: true,
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                  item.ok
                    ? "border-emerald-500/25 bg-emerald-500/5"
                    : "border-amber-500/40 bg-amber-500/10"
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-white">
                    {item.label}
                  </div>
                  <div
                    className={`text-[11px] ${
                      item.ok ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {item.status}
                  </div>
                </div>
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
              </div>
            ))}
          </div>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-surface-700 bg-surface-950/70 p-4 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={pledged}
              onChange={(e) => setPledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-brand-600"
            />
            <span>
              I agree to abide by the <strong>CodeSoch Integrity Policy</strong>.
              I understand that switching tabs, shifting windows, opening
              DevTools, using unauthorized extensions, or attempting screen
              capture will be logged and may auto-submit my exam.
            </span>
          </label>

          <button
            onClick={handleStartExam}
            disabled={!pledged}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" />
            Lock Fullscreen &amp; Start Proctored Exam ({exam.durationMin} mins)
          </button>
        </div>
      </div>
    );
  }

  // Active Locked Exam Arena
  return (
    <div className="exam-no-select flex min-h-screen flex-col bg-surface-950">
      <ProctorGuard
        active={started && !isFinalized}
        requireFullscreen={exam.requireFullscreen}
        blockCopyPaste={exam.blockCopyPaste}
        detectExtensions={exam.detectExtensions}
        detectScreenShare={exam.detectScreenShare}
        requireSingleMonitor={exam.requireSingleMonitor}
        onViolation={handleViolation}
      />

      {/* Top Locked HUD */}
      <header className="sticky top-0 z-30 border-b border-surface-700 bg-surface-900/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Proctor Active
            </span>
            <span className="text-sm font-bold text-white">{exam.title}</span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                attempt.strikes >= exam.maxStrikes - 1
                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              Strikes: {attempt.strikes} / {exam.maxStrikes}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-surface-700 bg-surface-950 px-3 py-1.5 font-mono text-xs font-bold text-white">
              <Clock className="h-3.5 w-3.5 text-brand-400" />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
            <button
              onClick={() => handleFinalSubmit("MANUAL")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500"
            >
              <Send className="h-3.5 w-3.5" />
              Finish &amp; Submit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-5 px-4 py-5 lg:grid-cols-12">
        {/* Left: Problems + Proctor Feed */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap gap-2">
            {problems.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => {
                  setSelectedProbId(p.id);
                  setOutput(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  p.id === problem?.id
                    ? "border-brand-500 bg-brand-600/20 text-brand-200"
                    : "border-surface-700 bg-surface-900 text-slate-400 hover:text-white"
                }`}
              >
                Q{idx + 1}: {p.title}
              </button>
            ))}
          </div>

          {problem && (
            <div className="rounded-2xl border border-surface-700 bg-surface-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-400">
                  {problem.category}
                </span>
                <span className="rounded bg-surface-800 px-2 py-0.5 text-[11px] text-slate-300">
                  50 pts
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-white">
                {problem.title}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-300">
                {problem.description}
              </p>
              <div className="mt-4 rounded-xl border border-surface-800 bg-surface-950 p-3 font-mono text-xs text-slate-300">
                {problem.constraints}
              </div>
            </div>
          )}

          {/* Live Proctor Event Log */}
          <div className="rounded-2xl border border-surface-700 bg-surface-900 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Anti-Cheat Log
              </span>
              <span className="text-[11px] text-slate-500">
                Risk: {attempt.riskScore}/100
              </span>
            </div>
            {violations.length === 0 ? (
              <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                Clean session — no violations recorded.
              </div>
            ) : (
              <div className="max-h-40 space-y-2 overflow-y-auto">
                {violations.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-200"
                  >
                    <div className="font-semibold">{v.type}</div>
                    <div className="text-[11px] text-red-200/80">{v.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Locked Code Editor */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between rounded-2xl border border-surface-700 bg-surface-900 px-4 py-2.5">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="rounded-lg border border-surface-700 bg-surface-950 px-3 py-1.5 text-xs font-semibold text-white outline-none"
            >
              <option value="JAVASCRIPT">JavaScript (Live VM)</option>
              <option value="PYTHON">Python 3</option>
              <option value="CPP">C++17</option>
              <option value="JAVA">Java 21</option>
            </select>

            <button
              onClick={handleRun}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? "Running..." : "Run & Evaluate"}
            </button>
          </div>

          <CodeEditor
            value={code}
            onChange={(val) => setCodeMap((prev) => ({ ...prev, [key]: val }))}
            language={language}
            blockClipboard={exam.blockCopyPaste}
            onBlockedClipboard={(action) =>
              handleViolation({
                type: "COPY_PASTE_ATTEMPT",
                severity: "MEDIUM",
                message: `Blocked unauthorized ${action.toUpperCase()} inside exam editor.`,
                metadata: { action },
                countAsStrike: true,
              })
            }
            heightClass="h-[420px]"
          />

          <div className="rounded-2xl border border-surface-700 bg-surface-900 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Evaluation Result
            </div>
            <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-surface-950 p-3 font-mono text-xs text-slate-200">
              {output ?? "Submit your solution to see test case results."}
            </pre>
          </div>
        </div>
      </main>
    </div>
  );
}
