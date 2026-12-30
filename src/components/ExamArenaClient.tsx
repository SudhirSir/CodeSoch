"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  Maximize2,
  Mic,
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
import { LiveMediaProctor } from "./LiveMediaProctor";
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
  isSecureBrowserClient?: boolean;
  mobileCamUrl?: string;
  mobileQrDataUrl?: string;
}

export function ExamArenaClient({
  exam,
  problems,
  initialAttempt,
  initialViolations,
  isSecureBrowserClient = false,
  mobileCamUrl = "",
  mobileQrDataUrl = "",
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
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [mediaReady, setMediaReady] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [screenReady, setScreenReady] = useState(false);
  const [screenLost, setScreenLost] = useState(false);
  const [screenWarn, setScreenWarn] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const [idVerified, setIdVerified] = useState<boolean>(Boolean(initialAttempt.idVerified));
  const [idPhoto, setIdPhoto] = useState<string | null>(initialAttempt.idPhotoSnapshot ?? null);
  const [verifyingId, setVerifyingId] = useState<boolean>(false);
  const [mobileSnapCount, setMobileSnapCount] = useState<number>(
    initialAttempt.mobileSnapshots?.length ?? 0
  );
  // #5 Internet Disconnection & Recovery + #8 Explicit DPDP Consent
  const [privacyConsent, setPrivacyConsent] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [queuedViolationCount, setQueuedViolationCount] = useState<number>(0);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  const draftStorageKey = `codesoch_exam_draft_${exam.id}_${initialAttempt.id}`;
  const violationQueueKey = `codesoch_vqueue_${initialAttempt.id}`;

  const STRIKE_LIMIT = 4;
  const requireCamera = exam.requireCamera ?? true;
  const requireMicrophone = exam.requireMicrophone ?? true;
  const requireMobileCam = Boolean(exam.requireMobileCam);
  const needsMedia = requireCamera || requireMicrophone;
  const canStartExam =
    pledged &&
    privacyConsent &&
    (!needsMedia || mediaReady) &&
    screenReady &&
    (!requireMobileCam || mobileSnapCount > 0);

  const isFinalized =
    attempt.status === "SUBMITTED" || attempt.status === "AUTO_SUBMITTED";

  useEffect(() => {
    setScan(runEnvironmentScan());
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    // Recover any unsaved code drafts after refresh/crash
    try {
      const savedDrafts = window.localStorage.getItem(draftStorageKey);
      if (savedDrafts) {
        const parsed = JSON.parse(savedDrafts) as Record<string, string>;
        if (parsed && Object.keys(parsed).length > 0) {
          setCodeMap((prev) => ({ ...prev, ...parsed }));
          setRecoveryNotice("Recovered saved code from your previous session.");
        }
      }
      const savedQ = window.localStorage.getItem(violationQueueKey);
      if (savedQ) {
        const q = JSON.parse(savedQ) as unknown[];
        if (Array.isArray(q)) setQueuedViolationCount(q.length);
      }
    } catch {
      // ignore storage errors
    }
  }, [draftStorageKey, violationQueueKey]);

  // Instant localStorage auto-save of every code edit for crash/disconnect recovery
  useEffect(() => {
    if (isFinalized) return;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(draftStorageKey, JSON.stringify(codeMap));
      } catch {
        // ignore quota errors
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [codeMap, draftStorageKey, isFinalized]);

  // Monitor internet disconnect/reconnect & flush queued offline violations automatically
  useEffect(() => {
    const flushQueue = async () => {
      try {
        const raw = window.localStorage.getItem(violationQueueKey);
        if (!raw) return;
        const queue = JSON.parse(raw) as Record<string, unknown>[];
        if (!Array.isArray(queue) || queue.length === 0) return;
        const remaining: Record<string, unknown>[] = [];
        let flushed = 0;
        for (const item of queue) {
          try {
            const res = await fetch(`/api/exams/${exam.id}/violations`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(item),
            });
            if (res.ok) {
              const data = await res.json();
              if (data.violation) {
                setViolations((prev) => [data.violation, ...prev]);
              }
              if (data.attempt) setAttempt(data.attempt);
              flushed++;
            } else {
              remaining.push(item);
            }
          } catch {
            remaining.push(item);
          }
        }
        window.localStorage.setItem(violationQueueKey, JSON.stringify(remaining));
        setQueuedViolationCount(remaining.length);
        if (flushed > 0) {
          setRecoveryNotice(`Back online · Synced ${flushed} queued integrity event(s).`);
          window.setTimeout(() => setRecoveryNotice(null), 5000);
        }
      } catch {
        // ignore parse errors
      }
    };

    const onOnline = () => {
      setIsOnline(true);
      void flushQueue();
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if (navigator.onLine) {
      void flushQueue();
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [exam.id, violationQueueKey]);

  // Poll mobile secondary camera pairing before exam starts when enabled
  useEffect(() => {
    if (started || isFinalized || !requireMobileCam || !initialAttempt.mobileCamToken) {
      return;
    }
    let cancelled = false;
    const checkPair = async () => {
      try {
        const res = await fetch(`/api/proctor/mobile/${initialAttempt.mobileCamToken}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && typeof data.snapshotCount === "number") {
          setMobileSnapCount(data.snapshotCount);
        }
      } catch {
        // ignore transient poll errors
      }
    };
    checkPair();
    const timer = window.setInterval(checkPair, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [started, isFinalized, requireMobileCam, initialAttempt.mobileCamToken]);

  useEffect(() => {
    return () => {
      mediaStream?.getTracks().forEach((t) => t.stop());
    };
  }, [mediaStream]);

  useEffect(() => {
    return () => {
      screenStream?.getTracks().forEach((t) => t.stop());
    };
  }, [screenStream]);

  const handleEnableScreenShare = async () => {
    setScreenWarn(null);
    const w = window as unknown as {
      __codesochAllowScreenShare?: boolean;
      __codesochScreenPickerOpen?: boolean;
    };
    w.__codesochAllowScreenShare = true;
    w.__codesochScreenPickerOpen = true;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: "monitor",
        } as MediaTrackConstraints,
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      const surface = (track?.getSettings?.() as { displaySurface?: string } | undefined)
        ?.displaySurface;

      if (surface && surface !== "monitor") {
        // Strictly reject single-tab or single-window shares — force Entire Screen!
        stream.getTracks().forEach((t) => t.stop());
        setScreenStream(null);
        setScreenReady(false);
        if (started && !isFinalized) {
          setScreenLost(true);
          handleViolation({
            type: "PARTIAL_SCREEN_SHARE",
            severity: "HIGH",
            message: `Rejected single "${surface}" share. Entire Screen is mandatory.`,
            metadata: { displaySurface: surface, flaggedForHumanReview: true },
            countAsStrike: true,
          });
        }
        setScreenWarn(
          `Single "${surface}" share is NOT allowed. Click Share Entire Screen again and choose the "Entire Screen" tab.`
        );
        return;
      }

      if (track) {
        track.onended = () => {
          setScreenReady(false);
          setScreenStream(null);
          if (!isFinalized) {
            setScreenLost(true);
            handleViolation({
              type: "SCREEN_SHARE_STOPPED",
              severity: "CRITICAL",
              message: "Candidate stopped screen sharing during the exam! Flagged for human review.",
              metadata: { flaggedForHumanReview: true },
              countAsStrike: true,
            });
          }
        };
      }

      setScreenStream(stream);
      setScreenReady(true);
      setScreenLost(false);
      if (started && exam.requireFullscreen && !document.fullscreenElement) {
        await requestExamFullscreen();
      }
    } catch {
      setScreenWarn(
        "Screen share permission was cancelled or denied. Share your entire screen for full exam integrity."
      );
      setScreenReady(false);
    } finally {
      w.__codesochAllowScreenShare = false;
      window.setTimeout(() => {
        w.__codesochScreenPickerOpen = false;
      }, 800);
    }
  };

  const handleEnableMedia = async () => {
    setMediaError(null);
    if (!requireCamera && !requireMicrophone) {
      setMediaReady(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: requireCamera
          ? { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } }
          : false,
        audio: requireMicrophone
          ? { echoCancellation: true, noiseSuppression: false, autoGainControl: true }
          : false,
      });
      setMediaStream(stream);
      setMediaReady(true);
    } catch {
      setMediaError(
        "Camera or Microphone permission was blocked. Please allow access in your browser bar for full proctoring (or continue flagged for human review)."
      );
      setMediaReady(false);
    }
  };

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

  // Continuous heartbeat: Single-Device Session Lock + IP Anomaly + Code Replay Snapshots
  useEffect(() => {
    if (!started || isFinalized) return;
    const sendBeat = async () => {
      const p = problems.find((x) => x.id === selectedProbId) ?? problems[0];
      const curCode = p ? codeMap[`${p.id}:${language}`] ?? p.starterJs : "";
      try {
        const res = await fetch(`/api/exams/${exam.id}/heartbeat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: attempt.id,
            problemId: p?.id,
            code: curCode,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.mobileSnapshotCount === "number") {
            setMobileSnapCount(data.mobileSnapshotCount);
          }
          if (data.sessionHijacked) {
            setWarningBanner(
              "Security Alert: Another device logged into your account! Single-device lock violation logged."
            );
          } else if (data.ipChanged) {
            setWarningBanner(
              "Security Alert: Network/IP change detected mid-exam! Flagged for Human Review."
            );
          }
        }
      } catch {
        // ignore transient offline beat
      }
    };
    const first = window.setTimeout(sendBeat, 3000);
    const beat = window.setInterval(sendBeat, 10000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(beat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, isFinalized, selectedProbId, language, codeMap]);

  const handleCaptureIdSelfie = async () => {
    if (!mediaStream) return;
    setVerifyingId(true);
    try {
      const v = document.createElement("video");
      v.srcObject = mediaStream;
      v.muted = true;
      await v.play();
      await new Promise((r) => setTimeout(r, 250));
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 240;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(v, 0, 0, 320, 240);
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(0, 212, 320, 28);
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`ID Selfie · ${new Date().toLocaleTimeString()}`, 8, 230);
      const photoDataUrl = c.toDataURL("image/jpeg", 0.62);
      v.pause();
      v.srcObject = null;

      const res = await fetch(`/api/exams/${exam.id}/verify-id`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: attempt.id, photoDataUrl }),
      });
      if (res.ok) {
        setIdPhoto(photoDataUrl);
        setIdVerified(true);
      }
    } finally {
      setVerifyingId(false);
    }
  };

  const handleViolation = async (payload: {
    type: ViolationType;
    severity: ViolationSeverity;
    message: string;
    evidenceImage?: string;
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
        const s = data.attempt.strikes ?? 0;
        if (s > 0 && !data.autoSubmitted) {
          setWarningBanner(
            `Warning ${s} of ${STRIKE_LIMIT}: ${payload.message} On warning ${STRIKE_LIMIT}, your exam will auto-submit and be flagged.`
          );
          window.setTimeout(() => {
            setWarningBanner((curr) => (curr?.startsWith(`Warning ${s} `) ? null : curr));
          }, 7000);
        }
      }
      if (data.autoSubmitted) {
        mediaStream?.getTracks().forEach((t) => t.stop());
        setMediaStream(null);
        screenStream?.getTracks().forEach((t) => t.stop());
        setScreenStream(null);
        setScreenLost(false);
        await exitExamFullscreen();
      }
    } catch {
      // Queue violation locally so it auto-syncs when internet reconnects
      try {
        const raw = window.localStorage.getItem(violationQueueKey);
        const queue = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
        queue.push({ attemptId: attempt.id, ...payload });
        window.localStorage.setItem(violationQueueKey, JSON.stringify(queue));
        setQueuedViolationCount(queue.length);
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const handleStartExam = async () => {
    setStartError(null);
    if (needsMedia && !mediaReady) {
      setStartError("Camera & Microphone access is mandatory before starting the exam.");
      return;
    }
    if (!screenReady) {
      setStartError("Entire Screen Share is mandatory before starting the exam.");
      return;
    }
    if (!privacyConsent) {
      setStartError("Please provide DPDP camera/mic/AI monitoring consent to start.");
      return;
    }
    if (!pledged) {
      setStartError("Please accept the Integrity Policy pledge to start.");
      return;
    }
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
    mediaStream?.getTracks().forEach((t) => t.stop());
    setMediaStream(null);
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    setScreenLost(false);
    await exitExamFullscreen();
    try {
      window.localStorage.removeItem(draftStorageKey);
      window.localStorage.removeItem(violationQueueKey);
    } catch {
      // ignore storage errors
    }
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

  // Hard server-verified gate when exam requires CodeSoch Secure Browser (.exe)
  if (exam.requireSecureBrowser && !isSecureBrowserClient && !isFinalized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-red-500/40 bg-surface-900 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-400">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            CodeSoch Secure Browser Required
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            <strong>{exam.title}</strong> requires OS-level lockdown (capture
            protection, single-app mode, and blocked remote/script tools).
            Please open this exam inside{" "}
            <strong>CodeSoch Secure Browser (.exe)</strong> instead of a normal
            web browser.
          </p>
          <div className="mt-5 rounded-xl border border-surface-700 bg-surface-950 p-3 font-mono text-xs text-slate-300">
            Required: Signed HMAC Kiosk Token (Not Detected)
          </div>
          <Link
            href="/student"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Student Portal
          </Link>
        </div>
      </div>
    );
  }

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
              <div className="text-xs text-slate-400">Warnings</div>
              <div className="mt-1 text-xl font-bold text-amber-300">
                {attempt.strikes}/{STRIKE_LIMIT}
              </div>
            </div>
            <div className="rounded-xl border border-surface-800 bg-surface-950 p-4">
              <div className="text-xs text-slate-400">Risk</div>
              <div className="mt-1 text-xl font-bold text-red-300">
                {attempt.riskScore}%
              </div>
            </div>
          </div>

          {attempt.needsHumanReview && (
            <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-left text-xs text-amber-200">
              <div className="font-semibold text-amber-300">
                Flagged for Human Review
              </div>
              <p className="mt-1 leading-relaxed">
                Multiple voices, multiple persons, or camera/audio anomalies were
                logged during this session. Your faculty proctor will review the
                telemetry before taking the final decision.
              </p>
            </div>
          )}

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

          {/* Live Camera & Voice Proctoring Check */}
          {(requireCamera || requireMicrophone) && (
            <div className="mt-4 rounded-xl border border-brand-500/30 bg-surface-950/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Camera className="h-4 w-4 text-brand-400" />
                    <Mic className="h-4 w-4 text-emerald-400" />
                    Live Camera &amp; Voice Proctoring
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Detects multiple persons, eye/head movement away from screen,
                    missing face, and multiple voices. Voice/camera flags are sent
                    for <strong>Human Review</strong> for the final decision.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableMedia}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    mediaReady
                      ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "bg-brand-600 text-white hover:bg-brand-500"
                  }`}
                >
                  {mediaReady ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Camera &amp; Mic Ready
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5" />
                      Enable Camera &amp; Mic
                    </>
                  )}
                </button>
              </div>
              {mediaError && (
                <div className="mt-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  {mediaError}
                </div>
              )}

              {/* Proctored Screen Share Check */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-surface-800 pt-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-white">
                    Entire Screen Share (Tab &amp; App Activity Monitor)
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Share your <strong>Entire Screen</strong> so unauthorized tab or
                    window switches are flagged. Stopping share triggers a warning
                    and Human Review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableScreenShare}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    screenReady
                      ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "bg-slate-800 text-white hover:bg-slate-700"
                  }`}
                >
                  {screenReady ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Screen Shared
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      Share Entire Screen
                    </>
                  )}
                </button>
              </div>
              {screenWarn && (
                <div className="mt-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  {screenWarn}
                </div>
              )}

              {/* Feature 1: Live Selfie / ID Verification */}
              {mediaReady && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-surface-800 pt-3">
                  <div className="flex items-center gap-3">
                    {idPhoto && (
                      <img
                        src={idPhoto}
                        alt="ID Verification Selfie"
                        className="h-12 w-16 rounded-lg border border-emerald-500/40 object-cover"
                      />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Live Selfie / ID Verification
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Captures your reference photo for Admin/Faculty identity comparison.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={verifyingId}
                    onClick={handleCaptureIdSelfie}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      idVerified
                        ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "bg-blue-600 text-white hover:bg-blue-500"
                    }`}
                  >
                    {verifyingId
                      ? "Capturing..."
                      : idVerified
                      ? "ID Verified (Retake)"
                      : "Capture ID Selfie"}
                  </button>
                </div>
              )}

              {/* Feature 4: Secondary Mobile Desk Camera (QR Code) */}
              {requireMobileCam && mobileQrDataUrl && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-surface-800 pt-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white">
                      Mobile Desk / Side Camera (Required QR Pair)
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Scan with your phone to stream desk &amp; side-angle snapshots before starting the exam.
                      {mobileSnapCount > 0 ? (
                        <span className="ml-1.5 font-semibold text-emerald-300">
                          Paired ({mobileSnapCount} snaps received)
                        </span>
                      ) : (
                        <span className="ml-1.5 font-semibold text-amber-300">
                          Waiting for first snapshot...
                        </span>
                      )}
                    </p>
                    {mobileCamUrl && (
                      <a
                        href={mobileCamUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block font-mono text-[10px] text-brand-400 hover:underline"
                      >
                        {mobileCamUrl}
                      </a>
                    )}
                  </div>
                  <img
                    src={mobileQrDataUrl}
                    alt="Mobile proctor QR code"
                    className="h-20 w-20 rounded-lg border border-surface-700 bg-white p-1"
                  />
                </div>
              )}
            </div>
          )}

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-950/30 p-4 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-blue-500"
            />
            <span>
              <strong>DPDP Privacy &amp; AI Monitoring Consent:</strong> I
              explicitly consent to local in-browser camera, microphone, and
              screen-share integrity checks during this exam. Raw continuous
              video/audio is <strong>not</strong> stored; only timestamped event
              snapshots are saved when a flag triggers.{" "}
              <strong>AI flags are advisory only</strong> — final decisions are
              always made by authorized human faculty.{" "}
              <a
                href="/privacy"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-blue-300 underline hover:text-blue-200"
              >
                Read Privacy Policy
              </a>
              .
            </span>
          </label>

          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-surface-700 bg-surface-950/70 p-4 text-xs text-slate-300">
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

          {/* Mandatory Pre-Exam Checklist */}
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
            {needsMedia && (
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
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                screenReady
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-red-500/15 text-red-300"
              }`}
            >
              {screenReady ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              Screen Share {screenReady ? "Ready" : "Required"}
            </span>
            {requireMobileCam && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                  mobileSnapCount > 0
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-red-500/15 text-red-300"
                }`}
              >
                {mobileSnapCount > 0 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                Mobile Camera {mobileSnapCount > 0 ? "Paired" : "Required"}
              </span>
            )}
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

          {startError && (
            <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-200">
              {startError}
            </div>
          )}

          <button
            onClick={handleStartExam}
            disabled={!canStartExam}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" />
            {canStartExam
              ? `Lock Fullscreen & Start Proctored Exam (${exam.durationMin} mins)`
              : requireMobileCam && mobileSnapCount === 0
              ? "Complete Permissions & Pair Mobile Camera to Start"
              : "Enable Camera, Mic & Entire Screen Share to Start"}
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

      <LiveMediaProctor
        active={started && !isFinalized}
        requireCamera={requireCamera}
        requireMicrophone={requireMicrophone}
        existingStream={mediaStream}
        onViolation={handleViolation}
      />

      {!isOnline && (
        <div className="z-40 flex items-center justify-between border-b border-amber-500/40 bg-amber-950/90 px-4 py-2 text-xs font-semibold text-amber-200">
          <span>
            Internet Disconnected — Your code and integrity events ({queuedViolationCount} queued) are saved locally and will auto-sync on reconnect.
          </span>
        </div>
      )}
      {isOnline && recoveryNotice && (
        <div className="z-40 flex items-center justify-between border-b border-emerald-500/30 bg-emerald-950/90 px-4 py-2 text-xs font-semibold text-emerald-200">
          <span>{recoveryNotice}</span>
          <button
            type="button"
            onClick={() => setRecoveryNotice(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {screenLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/95 p-6 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-surface-900 p-8 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-white">
              Screen Sharing Stopped
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Stopping screen share during the exam has been logged and flagged
              for <strong>Human Review</strong>. Please resume sharing your
              Entire Screen to continue.
            </p>
            {screenWarn && (
              <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200">
                {screenWarn}
              </div>
            )}
            <button
              type="button"
              onClick={handleEnableScreenShare}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-500"
            >
              <Maximize2 className="h-4 w-4" />
              Resume Entire Screen Share
            </button>
          </div>
        </div>
      )}

      {/* Top Locked HUD */}
      <header className="sticky top-0 z-30 border-b border-surface-700 bg-surface-900/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Proctor Active
            </span>
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                screenReady
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-300"
              }`}
            >
              {screenReady ? "Screen Shared" : "Screen Share Off"}
            </span>
            <span className="text-sm font-bold text-white">{exam.title}</span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                attempt.strikes >= STRIKE_LIMIT - 1
                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              Warnings: {attempt.strikes} / {STRIKE_LIMIT}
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

      {warningBanner && (
        <div className="border-b border-red-500/40 bg-red-950/90 px-4 py-2.5 text-center text-xs font-semibold text-red-100">
          <AlertTriangle className="mr-1.5 inline h-4 w-4 text-red-400" />
          {warningBanner}
        </div>
      )}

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
                Risk: {attempt.riskScore}%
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
            antiScriptGuard={true}
            onBlockedClipboard={(action) =>
              handleViolation({
                type: "COPY_PASTE_ATTEMPT",
                severity: "MEDIUM",
                message: `Blocked unauthorized ${action.toUpperCase()} inside exam editor.`,
                metadata: { action },
                countAsStrike: true,
              })
            }
            onScriptAnomaly={({ kind, message, metadata }) =>
              handleViolation({
                type:
                  kind === "SYNTHETIC"
                    ? "SYNTHETIC_INPUT_DETECTED"
                    : "AUTO_TYPER_DETECTED",
                severity: "CRITICAL",
                message,
                metadata: { ...metadata, kind, flaggedForHumanReview: true },
                countAsStrike: kind === "SYNTHETIC" || kind === "BULK_INJECT",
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
