"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Camera,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Globe,
  Languages,
  Layers,
  Maximize2,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { LiveMediaProctor } from "@/components/LiveMediaProctor";
import { ProctorGuard } from "@/components/ProctorGuard";
import { requestExamFullscreen } from "@/lib/anticheat";
import type {
  PrepCategory,
  ViolationSeverity,
  ViolationType,
} from "@/lib/types";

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

interface LoggedViolation {
  id: string;
  type: ViolationType;
  severity: ViolationSeverity;
  message: string;
  time: string;
  evidenceImage?: string;
}

const ICONS: Record<Exclude<PrepCategory, "CODING">, typeof BrainCircuit> = {
  APTITUDE: BrainCircuit,
  ENGLISH_VERBAL: Languages,
  OS: Cpu,
  NETWORKS: Globe,
  SYSTEM_DESIGN: Layers,
};

const STRIKE_LIMIT = 4;
const TEST_DURATION_SEC = 15 * 60;

export function PrepHubClient({ categories }: { categories: CategoryCard[] }) {
  const [activeCat, setActiveCat] = useState<CategoryCard | null>(null);
  const [questions, setQuestions] = useState<SafeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  // Exam Arena state
  const [examStarted, setExamStarted] = useState(false);
  const [pledged, setPledged] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(TEST_DURATION_SEC);
  const [warnings, setWarnings] = useState<number>(0);
  const [violations, setViolations] = useState<LoggedViolation[]>([]);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    totalQuestions: number;
    accuracyPct: number;
    weakTopics: string[];
    review: GradedReview[];
  } | null>(null);

  const submittingRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const mediaReady = Boolean(
    mediaStream &&
      mediaStream.getVideoTracks().some((t) => t.readyState === "live") &&
      mediaStream.getAudioTracks().some((t) => t.readyState === "live")
  );
  const screenReady = Boolean(
    screenStream &&
      screenStream.getVideoTracks().some((t) => t.readyState === "live")
  );
  const canStartExam = mediaReady && screenReady && pledged;

  const stopAllStreams = useCallback(() => {
    setMediaStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    setScreenStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopAllStreams();
    };
  }, [stopAllStreams]);

  const submitTest = useCallback(
    async (isAuto = false) => {
      if (!activeCat || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setAutoSubmitted(isAuto);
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
            answers: answersRef.current,
            timeTakenSec,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setResult(data);
        } else {
          setLaunchError(data.error ?? "Failed to submit test.");
        }
      } finally {
        setSubmitting(false);
        setExamStarted(false);
        submittingRef.current = false;
        stopAllStreams();
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    },
    [activeCat, startedAt, stopAllStreams]
  );

  // Live countdown timer
  useEffect(() => {
    if (!examStarted || result) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void submitTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [examStarted, result, submitTest]);

  // Warn if student stops Entire Screen share mid-test
  useEffect(() => {
    if (!screenStream || !examStarted || result) return;
    const track = screenStream.getVideoTracks()[0];
    if (!track) return;
    const onEnded = () => {
      handleViolation({
        type: "SCREEN_SHARE_STOPPED",
        severity: "HIGH",
        message: "Entire Screen sharing was stopped during the exam.",
        countAsStrike: true,
      });
    };
    track.addEventListener("ended", onEnded);
    return () => track.removeEventListener("ended", onEnded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenStream, examStarted, result]);

  const handleViolation = useCallback(
    (payload: {
      type: ViolationType;
      severity: ViolationSeverity;
      message: string;
      evidenceImage?: string;
      metadata?: Record<string, unknown>;
      countAsStrike: boolean;
    }) => {
      if (!examStarted || result || submittingRef.current) return;
      const entry: LoggedViolation = {
        id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: payload.type,
        severity: payload.severity,
        message: payload.message,
        time: new Date().toLocaleTimeString(),
        evidenceImage: payload.evidenceImage,
      };
      setViolations((prev) => [entry, ...prev]);
      setWarningBanner(payload.message);

      if (payload.countAsStrike) {
        setWarnings((prev) => {
          const next = prev + 1;
          if (next >= STRIKE_LIMIT) {
            void submitTest(true);
          }
          return next;
        });
      }
    },
    [examStarted, result, submitTest]
  );

  const openCategorySetup = async (cat: CategoryCard) => {
    setLaunchError(null);
    setMediaError(null);
    setScreenError(null);
    setLoading(true);
    setResult(null);
    setAnswers({});
    setWarnings(0);
    setViolations([]);
    setWarningBanner(null);
    setAutoSubmitted(false);
    setPledged(false);
    setExamStarted(false);
    setRemainingSec(TEST_DURATION_SEC);
    try {
      const res = await fetch(`/api/placement/tests?category=${cat.key}`);
      const data = await res.json();
      if (!res.ok) {
        setLaunchError(data.error ?? "Unable to load test questions.");
        return;
      }
      setActiveCat(cat);
      setQuestions(data.questions ?? []);
    } finally {
      setLoading(false);
    }
  };

  const handleEnableMedia = async () => {
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      setMediaStream(stream);
    } catch {
      setMediaError(
        "Camera & Microphone access is mandatory for TPC Exam Arena. Please allow both in Chrome."
      );
    }
  };

  const handleEnableScreenShare = async () => {
    setScreenError(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "monitor" },
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.() as
        | (MediaTrackSettings & { displaySurface?: string })
        | undefined;
      if (settings?.displaySurface && settings.displaySurface !== "monitor") {
        stream.getTracks().forEach((t) => t.stop());
        setScreenError(
          "Single tab/window share is NOT allowed. Please select 'Entire Screen'."
        );
        return;
      }
      setScreenStream(stream);
    } catch {
      setScreenError(
        "Entire Screen share is mandatory to start the proctored TPC test."
      );
    }
  };

  const handleStartExam = async () => {
    if (!canStartExam) return;
    await requestExamFullscreen();
    setStartedAt(Date.now());
    setRemainingSec(TEST_DURATION_SEC);
    setExamStarted(true);
  };

  const exitToHub = () => {
    stopAllStreams();
    setActiveCat(null);
    setExamStarted(false);
    setResult(null);
    setViolations([]);
    setWarnings(0);
    setWarningBanner(null);
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const riskPct = Math.min(100, warnings * 25);
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");

  // 1) Pre-Exam Proctoring Gate (Mandatory Camera + Mic + Entire Screen Share + Pledge)
  if (activeCat && !examStarted && !result) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <button
          onClick={exitToHub}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to TPC Practice Tests
        </button>

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-[11px] font-semibold text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                TPC Proctored Exam Arena · Chrome Mode
              </span>
              <h2 className="mt-2.5 text-2xl font-bold text-white">
                {activeCat.label} — Placement Test
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {questions.length} questions · 15 mins · {STRIKE_LIMIT} warnings
                auto-submit · ST Guru Ji disabled
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            {/* Camera & Mic */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Camera className="h-4 w-4 text-blue-400" />
                  Live Camera &amp; Microphone (Mandatory)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Local AI detects multiple persons, phone usage, gaze away, and
                  multiple human voices with screenshot proof.
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnableMedia}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  mediaReady
                    ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "bg-blue-600 text-white hover:bg-blue-500"
                }`}
              >
                {mediaReady ? "Camera & Mic Ready" : "Enable Camera & Mic"}
              </button>
            </div>
            {mediaError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
                {mediaError}
              </div>
            )}

            {/* Entire Screen Share */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Monitor className="h-4 w-4 text-emerald-400" />
                  Entire Screen Share (Mandatory)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Select <strong>Entire Screen</strong> only — single tab or
                  window sharing is blocked.
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnableScreenShare}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  screenReady
                    ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "bg-slate-800 text-white hover:bg-slate-700"
                }`}
              >
                {screenReady ? "Entire Screen Shared" : "Share Entire Screen"}
              </button>
            </div>
            {screenError && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                {screenError}
              </div>
            )}
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={pledged}
              onChange={(e) => setPledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-blue-600"
            />
            <span>
              I agree to abide by the <strong>CodeSoch Exam Integrity Policy</strong>.
              Switching tabs, exiting fullscreen, opening DevTools, copy/paste,
              multiple persons, or multiple human voices will trigger warnings and
              <strong> auto-submit on warning #{STRIKE_LIMIT}</strong>.
            </span>
          </label>

          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                mediaReady
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-red-500/15 text-red-300"
              }`}
            >
              {mediaReady ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              Camera &amp; Mic {mediaReady ? "Ready" : "Required"}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                screenReady
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-red-500/15 text-red-300"
              }`}
            >
              {screenReady ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              Entire Screen {screenReady ? "Ready" : "Required"}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                pledged
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {pledged ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              Integrity Pledge {pledged ? "Accepted" : "Pending"}
            </span>
          </div>

          <button
            onClick={handleStartExam}
            disabled={!canStartExam}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" />
            {canStartExam
              ? "Lock Fullscreen & Start Proctored Exam Arena"
              : "Enable Camera, Mic, Entire Screen & Pledge to Start"}
          </button>
        </div>
      </div>
    );
  }

  // 2) Active Locked Proctored Exam Arena (Fullscreen Overlay)
  if (activeCat && examStarted && !result) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-slate-950 text-white select-none"
        onCopy={(e) => e.preventDefault()}
        onPaste={(e) => e.preventDefault()}
        onCut={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <ProctorGuard
          active={examStarted && !result}
          requireFullscreen={true}
          blockCopyPaste={true}
          detectExtensions={true}
          detectScreenShare={true}
          requireSingleMonitor={true}
          onViolation={handleViolation}
        />

        {/* Top Exam Arena Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              LIVE PROCTORED ARENA
            </span>
            <div>
              <div className="text-sm font-bold text-white">{activeCat.label}</div>
              <div className="text-[11px] text-slate-400">
                Answered {Object.keys(answers).length}/{questions.length} · ST Guru Ji Disabled
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 font-mono text-white">
              <Clock className="h-3.5 w-3.5 text-blue-400" />
              {mm}:{ss}
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 ${
                warnings === 0
                  ? "bg-emerald-500/15 text-emerald-300"
                  : warnings >= 3
                  ? "bg-red-500/20 text-red-300"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              Warnings: {warnings}/{STRIKE_LIMIT}
            </span>
            <span className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-300">
              Risk: {riskPct}%
            </span>
            <button
              onClick={() => void submitTest(false)}
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Exam"}
            </button>
          </div>
        </header>

        {warningBanner && (
          <div className="flex items-center justify-between gap-3 border-b border-red-500/40 bg-red-500/15 px-5 py-2 text-xs font-medium text-red-200">
            <span className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              Warning ({warnings}/{STRIKE_LIMIT}): {warningBanner}
            </span>
            <button
              onClick={() => setWarningBanner(null)}
              className="text-[11px] text-red-300 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Questions + Live Camera Proctor Sidebar */}
        <div className="grid flex-1 overflow-hidden lg:grid-cols-[1fr_320px]">
          <main className="overflow-y-auto p-6">
            <div className="mx-auto max-w-3xl space-y-5">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-400">
                      Q{idx + 1} · {q.topic}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-white">
                    {q.prompt}
                  </p>
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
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
                              ? "border-blue-500 bg-blue-500/20 font-semibold text-white"
                              : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </main>

          <aside className="flex flex-col gap-4 overflow-y-auto border-l border-slate-800 bg-slate-900/80 p-4">
            <LiveMediaProctor
              active={examStarted && !result}
              requireCamera={true}
              requireMicrophone={true}
              existingStream={mediaStream}
              onViolation={handleViolation}
            />

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Integrity Log ({violations.length})
              </div>
              {violations.length === 0 ? (
                <p className="mt-2 text-[11px] text-emerald-400">
                  Clean session — no violations detected.
                </p>
              ) : (
                <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                  {violations.slice(0, 8).map((v) => (
                    <div
                      key={v.id}
                      className="rounded-lg border border-red-500/25 bg-red-500/10 p-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between font-semibold text-red-300">
                        <span>{v.type}</span>
                        <span className="text-[10px] text-slate-400">{v.time}</span>
                      </div>
                      <p className="mt-0.5 text-slate-300">{v.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // 3) Post-Exam Result & AI Integrity Summary
  if (activeCat && result) {
    return (
      <div className="space-y-6">
        <button
          onClick={exitToHub}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to TPC Practice Tests
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                  autoSubmitted || warnings >= STRIKE_LIMIT
                    ? "bg-red-50 text-red-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {autoSubmitted || warnings >= STRIKE_LIMIT ? (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Auto-Submitted · Flagged for Review
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Submitted Successfully
                  </>
                )}
              </span>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">
                {activeCat.label} — Exam Report
              </h2>
            </div>

            <div className="flex flex-wrap gap-3 text-center">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                <div className="text-[11px] text-slate-500">Score</div>
                <div className="text-lg font-bold text-slate-950">
                  {result.score}/{result.totalQuestions} ({result.accuracyPct}%)
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                <div className="text-[11px] text-slate-500">Warnings</div>
                <div className="text-lg font-bold text-amber-600">
                  {warnings}/{STRIKE_LIMIT}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                <div className="text-[11px] text-slate-500">AI Risk</div>
                <div className="text-lg font-bold text-red-600">{riskPct}%</div>
              </div>
            </div>
          </div>

          {result.weakTopics.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-xs text-amber-800">
              <strong>Topics to Improve:</strong> {result.weakTopics.join(", ")}.
              Your AI Coach analytics have been updated automatically.
            </div>
          )}

          {violations.length > 0 && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50/70 p-4">
              <div className="text-xs font-bold text-red-800">
                Proctoring Violations Logged ({violations.length})
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {violations.slice(0, 6).map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg border border-red-200 bg-white p-2.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-red-700">
                      <span>{v.type}</span>
                      <span className="text-[10px] text-slate-400">{v.time}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{v.message}</p>
                    {v.evidenceImage && (
                      <img
                        src={v.evidenceImage}
                        alt={v.type}
                        className="mt-2 h-24 w-full rounded object-cover"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 space-y-3">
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
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                  )}
                </div>
                <p className="mt-2 text-slate-700">
                  <strong>Explanation:</strong> {r.explanation}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() => openCategorySetup(activeCat)}
              className="rounded-xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-slate-200"
            >
              Retake in Exam Arena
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
      </div>
    );
  }

  // 0) Category Selection Hub
  return (
    <div className="space-y-6">
      {launchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {launchError}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/student/compiler"
          className="flex flex-col justify-between rounded-2xl border border-brand-500/30 bg-gradient-to-br from-blue-50 to-white p-6 transition hover:border-brand-400"
        >
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 ring-1 ring-brand-500/30">
              <Code2 className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-950">Coding IDE</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Freeform multi-language compiler (C, C++, Java, Python,
              JavaScript, TypeScript, Go, Scala, C#) — write and run any code
              live.
            </p>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs font-semibold text-blue-700">
            <span>Open Compiler</span>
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
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
                    Camera
                  </span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                    Voice
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                    Entire Screen
                  </span>
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                    Exam Arena
                  </span>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-xs text-slate-500">
                  {cat.questionCount} questions · {cat.attemptCount} attempt(s)
                </span>
                <button
                  onClick={() => openCategorySetup(cat)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  Open Exam Arena
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
