"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Code2,
  Cpu,
  Globe,
  Languages,
  Layers,
  XCircle,
} from "lucide-react";
import type { PrepCategory } from "@/lib/types";

interface CategoryCard {
  key: Exclude<PrepCategory, "CODING">;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  questionCount: number;
  attemptCount: number;
  bestAccuracy: number | null;
}

interface SafeQuestion {
  id: string;
  topic: string;
  difficulty: string;
  prompt: string;
  options: string[];
}

interface GradedReview {
  questionId: string;
  prompt: string;
  topic: string;
  selectedIndex: number;
  correctIndex: number;
  correct: boolean;
  explanation: string;
}

const ICONS: Record<Exclude<PrepCategory, "CODING">, typeof BrainCircuit> = {
  APTITUDE: BrainCircuit,
  ENGLISH_VERBAL: Languages,
  OS: Cpu,
  NETWORKS: Globe,
  SYSTEM_DESIGN: Layers,
};

export function PrepHubClient({ categories }: { categories: CategoryCard[] }) {
  const [activeCat, setActiveCat] = useState<CategoryCard | null>(null);
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    totalQuestions: number;
    accuracyPct: number;
    weakTopics: string[];
    review: GradedReview[];
  } | null>(null);

  const startTest = async (cat: CategoryCard) => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await fetch(`/api/placement/tests?category=${cat.key}`);
      const data = await res.json();
      setActiveCat(cat);
      setQuestions(data.questions ?? []);
      setStartedAt(Date.now());
    } finally {
      setLoading(false);
    }
  };

  const submitTest = async () => {
    if (!activeCat) return;
    setSubmitting(true);
    try {
      const timeTakenSec = Math.max(
        5,
        Math.round((Date.now() - startedAt) / 1000)
      );
      const res = await fetch("/api/placement/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: activeCat.key,
          answers,
          timeTakenSec,
        }),
      });
      const data = await res.json();
      if (res.ok) setResult(data);
    } finally {
      setSubmitting(false);
    }
  };

  // Active quiz view
  if (activeCat) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setActiveCat(null);
            setResult(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Placement Test Hub
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${activeCat.color}`}
              >
                {activeCat.shortLabel}
              </span>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">
                {activeCat.label} — Placement Practice Test
              </h2>
            </div>
            {result && (
              <div className="rounded-xl border border-brand-500/40 bg-blue-50 px-4 py-2 text-right">
                <div className="text-xs text-blue-800">Your Score</div>
                <div className="text-2xl font-bold text-slate-950">
                  {result.score}/{result.totalQuestions} ({result.accuracyPct}%)
                </div>
              </div>
            )}
          </div>

          {!result ? (
            <div className="mt-6 space-y-6">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-600">
                      Q{idx + 1} · {q.topic}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-950">
                    {q.prompt}
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const picked = answers[q.id] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                          }
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                            picked
                              ? "border-brand-500 bg-blue-50 font-semibold text-slate-950"
                              : "border-slate-200 bg-white text-slate-700 hover:border-surface-500"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-xs text-slate-500">
                  Answered {Object.keys(answers).length} / {questions.length}
                </span>
                <button
                  onClick={submitTest}
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-60"
                >
                  {submitting ? "Grading..." : "Submit & Get AI Breakdown"}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {result.weakTopics.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-xs text-amber-800">
                  <strong>Topics to Improve:</strong>{" "}
                  {result.weakTopics.join(", ")}. Your AI Coach analytics have
                  been updated automatically.
                </div>
              )}

              <div className="space-y-3">
                {result.review.map((r, idx) => (
                  <div
                    key={r.questionId}
                    className={`rounded-xl border p-4 text-xs ${
                      r.correct
                        ? "border-emerald-500/30 bg-emerald-50/70"
                        : "border-red-500/30 bg-red-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-950">
                        Q{idx + 1}: {r.prompt}
                      </span>
                      {r.correct ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-400" />
                      )}
                    </div>
                    <p className="mt-2 text-slate-700">
                      <strong>Explanation:</strong> {r.explanation}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => startTest(activeCat)}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-slate-200"
                >
                  Retake Test
                </button>
                <Link
                  href="/student/analytics"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  View Updated AI Coach Report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {/* Coding shortcut card */}
      <Link
        href="/student/practice"
        className="flex flex-col justify-between rounded-2xl border border-brand-500/30 bg-gradient-to-br from-blue-50 to-white p-6 transition hover:border-brand-400"
      >
        <div>
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 ring-1 ring-brand-500/30">
            <Code2 className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-950">Coding &amp; DSA IDE</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Live problem solving with instant JavaScript test-case execution and
            multi-language Judge0 support.
          </p>
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs font-semibold text-blue-700">
          <span>Open Coding Arena</span>
          <ArrowRight className="h-4 w-4" />
        </div>
      </Link>

      {categories.map((cat) => {
        const Icon = ICONS[cat.key];
        return (
          <div
            key={cat.key}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand-500/40"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${cat.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {cat.bestAccuracy !== null && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Best: {cat.bestAccuracy}%
                  </span>
                )}
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-950">{cat.label}</h2>
              <p className="mt-1.5 text-sm text-slate-500">{cat.description}</p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="text-xs text-slate-500">
                {cat.questionCount} questions · {cat.attemptCount} attempt(s)
              </span>
              <button
                onClick={() => startTest(cat)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Start Test
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
