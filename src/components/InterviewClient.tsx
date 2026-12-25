"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { InterviewSession } from "@/lib/types";

interface InterviewClientProps {
  tracks: Record<string, { title: string; questions: string[] }>;
  initialSessions: InterviewSession[];
}

export function InterviewClient({
  tracks,
  initialSessions,
}: InterviewClientProps) {
  const trackKeys = Object.keys(tracks);
  const [selectedTrack, setSelectedTrack] = useState(trackKeys[0] ?? "SDE-1 Full Stack");
  const [companyStyle, setCompanyStyle] = useState("Product (FAANG-style)");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [activeResult, setActiveResult] = useState<InterviewSession | null>(null);
  const [history, setHistory] = useState<InterviewSession[]>(initialSessions);

  const track = tracks[selectedTrack];

  const handleStart = () => {
    setActiveResult(null);
    setAnswers(track.questions.map(() => ""));
    setStarted(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const responses = track.questions.map((question, i) => ({
        question,
        answer: answers[i] || "",
      }));
      const res = await fetch("/api/placement/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: selectedTrack,
          companyStyle,
          responses,
        }),
      });
      const data = await res.json();
      if (res.ok && data.session) {
        setActiveResult(data.session);
        setHistory((prev) => [data.session, ...prev]);
        setStarted(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Interview Panel */}
      <div className="space-y-6 lg:col-span-8">
        {!started && !activeResult && (
          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-brand-500/30">
                <Mic className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-950">
                  Configure Your AI Mock Interview
                </h2>
                <p className="text-xs text-slate-500">
                  Receive instant rubric scoring across Technical Depth,
                  Communication &amp; Problem Solving.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500">
                  Interview Track
                </label>
                <select
                  value={selectedTrack}
                  onChange={(e) => setSelectedTrack(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-950 outline-none focus:border-brand-500"
                >
                  {trackKeys.map((k) => (
                    <option key={k} value={k}>
                      {tracks[k].title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-500">
                  Company Style
                </label>
                <select
                  value={companyStyle}
                  onChange={(e) => setCompanyStyle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-950 outline-none focus:border-brand-500"
                >
                  <option>Product (FAANG-style)</option>
                  <option>Startup / High-Growth</option>
                  <option>Service (TCS / Infosys / Wipro)</option>
                  <option>Core CS / Systems</option>
                </select>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Sample Round Format ({track.questions.length} Questions)
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {track.questions.map((q, i) => (
                  <li key={i}>
                    <span className="font-semibold text-blue-600">
                      Q{i + 1}:
                    </span>{" "}
                    {q}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={handleStart}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm shadow-brand-600/25 transition hover:bg-blue-700"
            >
              <Sparkles className="h-4 w-4" />
              Start AI Mock Interview
            </button>
          </div>
        )}

        {started && (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-brand-500/40 bg-white p-7"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Live AI Interview · {companyStyle}
                </div>
                <h2 className="mt-1 text-xl font-bold text-slate-950">
                  {track.title}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Session Active
              </span>
            </div>

            {track.questions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="text-xs font-semibold text-blue-700">
                  AI Interviewer · Question {idx + 1} of {track.questions.length}
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-950">{q}</p>
                <textarea
                  required
                  rows={4}
                  value={answers[idx] ?? ""}
                  onChange={(e) => {
                    const next = [...answers];
                    next[idx] = e.target.value;
                    setAnswers(next);
                  }}
                  placeholder="Type your response as you would speak it in a real interview (mention trade-offs, complexity, examples & metrics)..."
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none focus:border-brand-500"
                />
              </div>
            ))}

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStarted(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? "AI Evaluating..." : "Submit for AI Evaluation"}
              </button>
            </div>
          </form>
        )}

        {activeResult && (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  AI Interview Scorecard Ready
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-950">
                  {activeResult.track} — {activeResult.overallScore}/100
                </h2>
              </div>
              <button
                onClick={() => setActiveResult(null)}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Start Another Round
              </button>
            </div>

            <p className="rounded-xl border border-brand-500/30 bg-blue-50 p-4 text-sm text-slate-800">
              {activeResult.summary}
            </p>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Technical</div>
                <div className="mt-1 text-2xl font-bold text-slate-950">
                  {activeResult.technicalScore}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Communication</div>
                <div className="mt-1 text-2xl font-bold text-sky-700">
                  {activeResult.communicationScore}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Problem Solving</div>
                <div className="mt-1 text-2xl font-bold text-emerald-700">
                  {activeResult.problemSolvingScore}%
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {activeResult.turns.map((t, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-950">
                      Q{i + 1}: {t.question}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-700">
                      {t.score}/100
                    </span>
                  </div>
                  <p className="mt-2 text-slate-700">{t.feedback}</p>
                  {t.strengths.length > 0 && (
                    <div className="mt-2 text-emerald-700">
                      <strong>Strengths:</strong> {t.strengths.join(" ")}
                    </div>
                  )}
                  {t.improvements.length > 0 && (
                    <div className="mt-1 text-amber-700">
                      <strong>To Improve:</strong> {t.improvements.join(" ")}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Link
              href="/student/analytics"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              See how this updated your AI Placement Readiness →
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Sidebar: Past Interviews */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-950">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            Past Mock Sessions ({history.length})
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">
              Complete your first AI interview to track your communication and
              technical growth.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setStarted(false);
                    setActiveResult(s);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-brand-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-950">
                      {s.track}
                    </span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700">
                      {s.overallScore}%
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {s.companyStyle}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500">
          <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-950">
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
            Interview Tips from AI Coach
          </div>
          <ul className="space-y-1.5">
            <li>• State time &amp; space complexity before optimizing.</li>
            <li>• Use STAR (Situation, Task, Action, Result) for HR prompts.</li>
            <li>• Mention real bottlenecks, metrics, and trade-offs.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
