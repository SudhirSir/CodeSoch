"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Maximize2,
  Play,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  exitExamFullscreen,
  requestExamFullscreen,
} from "@/lib/anticheat";
import { CodeEditor } from "./CodeEditor";
import { ProctorGuard } from "./ProctorGuard";
import { BrandLogo } from "./BrandLogo";
import type { ExamConfig, Language, OaInvite, Problem } from "@/lib/types";

interface OaTakeClientProps {
  token: string;
  initialInvite: OaInvite;
  exam: ExamConfig;
  problems: (Problem & { hiddenCount?: number })[];
  companyName: string;
}

export function OaTakeClient({
  token,
  initialInvite,
  exam,
  problems,
  companyName,
}: OaTakeClientProps) {
  const [invite, setInvite] = useState<OaInvite>(initialInvite);
  const [started, setStarted] = useState(initialInvite.status === "IN_PROGRESS");
  const [pledged, setPledged] = useState(false);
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

  const completed = invite.status === "COMPLETED";

  useEffect(() => {
    if (!started || completed) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, completed]);

  const handleStart = async () => {
    await requestExamFullscreen();
    const res = await fetch(`/api/oa/take/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "START" }),
    });
    const data = await res.json();
    if (data.invite) setInvite(data.invite);
    setStarted(true);
  };

  const handleFinish = async () => {
    const res = await fetch(`/api/oa/take/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SUBMIT" }),
    });
    const data = await res.json();
    if (data.invite) setInvite(data.invite);
    await exitExamFullscreen();
  };

  const handleViolation = async (countAsStrike: boolean) => {
    const res = await fetch(`/api/oa/take/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "VIOLATION", countAsStrike }),
    });
    const data = await res.json();
    if (data.invite) setInvite(data.invite);
    if (data.autoSubmitted) await exitExamFullscreen();
  };

  const problem = problems.find((p) => p.id === selectedProbId) ?? problems[0];
  const key = `${problem?.id}:${language}`;
  const code = codeMap[key] ?? problem?.starterJs ?? "";

  const handleRun = async () => {
    if (!problem) return;
    setRunning(true);
    setOutput(null);
    try {
      const res = await fetch(`/api/oa/take/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RUN",
          problemId: problem.id,
          language,
          code,
        }),
      });
      const data = await res.json();
      if (data.invite) setInvite(data.invite);
      setOutput(
        `[${data.status}] ${data.output} (${data.passedCases}/${data.totalCases} passed, ${data.runtimeMs}ms)`
      );
    } finally {
      setRunning(false);
    }
  };

  if (completed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] p-6">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-950">
            Assessment Submitted
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Thank you, <strong>{invite.candidateName}</strong>. Your submission
            for <strong>{exam.title}</strong> ({companyName}) has been
            recorded for shortlisting review.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Score</div>
              <div className="mt-1 text-lg font-bold text-slate-950">
                {invite.score}/{invite.maxScore}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Strikes</div>
              <div className="mt-1 text-lg font-bold text-amber-700">
                {invite.strikes}/{exam.maxStrikes}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Risk</div>
              <div className="mt-1 text-lg font-bold text-slate-800">
                {invite.riskScore}/100
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] p-6">
        <div className="mb-6">
          <BrandLogo variant="light" />
        </div>
        <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Online Hiring Assessment · {companyName}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            {exam.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{exam.description}</p>

          <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div>
              <span className="text-slate-500">Candidate:</span>{" "}
              <strong className="text-slate-900">{invite.candidateName}</strong>
            </div>
            <div>
              <span className="text-slate-500">Email:</span>{" "}
              <strong className="font-mono text-slate-900">
                {invite.candidateEmail}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Duration:</span>{" "}
              <strong className="text-slate-900">
                {exam.durationMin} minutes
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Max Strikes:</span>{" "}
              <strong className="text-slate-900">{exam.maxStrikes}</strong>
            </div>
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={pledged}
              onChange={(e) => setPledged(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I agree to take this assessment honestly without switching tabs,
              copying/pasting, using browser extensions, or screen sharing. Zero
              AI assistance is allowed.
            </span>
          </label>

          <button
            onClick={handleStart}
            disabled={!pledged}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" />
            Lock Fullscreen &amp; Begin Assessment
          </button>
        </div>
      </main>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="exam-no-select flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <ProctorGuard
        active={started && !completed}
        requireFullscreen={exam.requireFullscreen}
        blockCopyPaste={exam.blockCopyPaste}
        detectExtensions={exam.detectExtensions}
        detectScreenShare={exam.detectScreenShare}
        requireSingleMonitor={exam.requireSingleMonitor}
        onViolation={(p) => handleViolation(p.countAsStrike)}
      />

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Proctor Active · Zero AI
            </span>
            <span className="text-sm font-bold text-slate-950">{exam.title}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
              Strikes: {invite.strikes}/{exam.maxStrikes}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-bold">
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
            <button
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              <Send className="h-3.5 w-3.5" />
              Finish &amp; Submit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-5 px-4 py-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="flex flex-wrap gap-2">
            {problems.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => {
                  setSelectedProbId(p.id);
                  setOutput(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  p.id === problem?.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                Q{idx + 1}: {p.title}
                {invite.solvedProblemIds.includes(p.id) ? " ✓" : ""}
              </button>
            ))}
          </div>

          {problem && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-600">
                  {problem.category}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                  50 pts
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-950">
                {problem.title}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                {problem.description}
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700">
                {problem.constraints}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold outline-none"
            >
              <option value="JAVASCRIPT">JavaScript (Live VM)</option>
              <option value="PYTHON">Python 3</option>
              <option value="CPP">C++17</option>
              <option value="JAVA">Java 21</option>
            </select>
            <button
              onClick={handleRun}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {running ? "Running..." : "Run & Submit Code"}
            </button>
          </div>

          <CodeEditor
            value={code}
            onChange={(val) => setCodeMap((prev) => ({ ...prev, [key]: val }))}
            language={language}
            blockClipboard={exam.blockCopyPaste}
            onBlockedClipboard={() => handleViolation(true)}
            heightClass="h-[400px]"
          />

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Test Output
            </div>
            <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[#0d1117] p-3 font-mono text-xs text-slate-100">
              {output ?? "// Run your solution to evaluate test cases."}
            </pre>
          </div>
        </div>
      </main>
    </div>
  );
}
