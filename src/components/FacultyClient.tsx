"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { ExamAttempt, ExamConfig, Problem, ProctorViolation } from "@/lib/types";

interface FacultyClientProps {
  initialExams: ExamConfig[];
  initialAttempts: ExamAttempt[];
  initialViolations: ProctorViolation[];
  problems: Problem[];
}

export function FacultyClient({
  initialExams,
  initialAttempts,
  initialViolations,
  problems,
}: FacultyClientProps) {
  const [exams, setExams] = useState<ExamConfig[]>(initialExams);
  const [selectedExamId, setSelectedExamId] = useState(initialExams[0]?.id ?? "");
  const [attempts, setAttempts] = useState<ExamAttempt[]>(initialAttempts);
  const [violations, setViolations] = useState<ProctorViolation[]>(initialViolations);
  const [refreshing, setRefreshing] = useState(false);

  // Create exam modal state
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("CS-401");
  const [description, setDescription] = useState(
    "Timed proctored coding assessment with fullscreen lock and extension scanning."
  );
  const [durationMin, setDurationMin] = useState(60);
  const [maxStrikes, setMaxStrikes] = useState(4);
  const [selectedProbs, setSelectedProbs] = useState<string[]>(
    problems.slice(0, 2).map((p) => p.id)
  );
  const [requireFullscreen, setRequireFullscreen] = useState(true);
  const [blockCopyPaste, setBlockCopyPaste] = useState(true);
  const [detectExtensions, setDetectExtensions] = useState(true);
  const [detectScreenShare, setDetectScreenShare] = useState(true);
  const [requireSingleMonitor, setRequireSingleMonitor] = useState(true);
  const [requireCamera, setRequireCamera] = useState(true);
  const [requireMicrophone, setRequireMicrophone] = useState(true);
  const [requireSecureBrowser, setRequireSecureBrowser] = useState(false);
  const [requireMobileCam, setRequireMobileCam] = useState(false);
  const [creating, setCreating] = useState(false);

  const refreshMonitor = async (examId = selectedExamId) => {
    if (!examId) return;
    setRefreshing(true);
    try {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();
      if (data.attempts) setAttempts(data.attempts);
      if (data.violations) setViolations(data.violations);
    } finally {
      setRefreshing(false);
    }
  };

  const handleForceSubmit = async (attemptId: string) => {
    const res = await fetch(`/api/exams/${selectedExamId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, reason: "FACULTY_FORCE" }),
    });
    if (res.ok) {
      await refreshMonitor();
    }
  };

  const handleReviewDecision = async (
    attemptId: string,
    decision: "CLEARED" | "DISQUALIFIED"
  ) => {
    const notes =
      decision === "DISQUALIFIED"
        ? "Confirmed violation during human proctor review."
        : "Reviewed telemetry — cleared by faculty proctor.";
    const res = await fetch(`/api/exams/${selectedExamId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, decision, notes }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.attempt) {
        setAttempts((prev) =>
          prev.map((a) => (a.id === attemptId ? data.attempt : a))
        );
      }
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProbs.length === 0) return;
    setCreating(true);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          courseCode,
          description,
          durationMin,
          maxStrikes,
          requireFullscreen,
          blockCopyPaste,
          detectExtensions,
          detectScreenShare,
          requireSingleMonitor,
          requireCamera,
          requireMicrophone,
          requireSecureBrowser,
          requireMobileCam,
          problemIds: selectedProbs,
        }),
      });
      const data = await res.json();
      if (res.ok && data.exam) {
        setExams((prev) => [data.exam, ...prev]);
        setSelectedExamId(data.exam.id);
        setShowCreate(false);
        setTitle("");
        await refreshMonitor(data.exam.id);
      }
    } finally {
      setCreating(false);
    }
  };

  const currentExam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
  const examAttempts = attempts.filter((a) => a.examId === currentExam?.id);
  const examViolations = violations.filter((v) => v.examId === currentExam?.id);
  const flaggedCount = examAttempts.filter(
    (a) => a.status === "FLAGGED" || a.status === "AUTO_SUBMITTED"
  ).length;
  const humanReviewCount = examAttempts.filter(
    (a) => a.needsHumanReview && a.reviewStatus !== "CLEARED"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Faculty Command Center
          </div>
          <h1 className="mt-1 text-3xl font-bold text-slate-950">
            Exam Management &amp; Live Proctoring
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refreshMonitor()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh Telemetry
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-600/25 transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Create Proctored Exam
          </button>
        </div>
      </div>

      {/* Create Exam Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateExam}
          className="rounded-2xl border border-brand-500/40 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-slate-950">
            Configure New Proctored Exam
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Exam Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Data Structures End-Sem Practical"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none focus:border-brand-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Course Code
                </label>
                <input
                  required
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-950 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Mins
                </label>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-950 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                  Max Strikes
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxStrikes}
                  onChange={(e) => setMaxStrikes(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-950 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Instructions / Description
            </label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-950 outline-none"
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Fullscreen Lock", requireFullscreen, setRequireFullscreen],
              ["Block Copy/Paste", blockCopyPaste, setBlockCopyPaste],
              ["Extension Scan", detectExtensions, setDetectExtensions],
              ["Screen-Share Guard", detectScreenShare, setDetectScreenShare],
              ["Single Monitor", requireSingleMonitor, setRequireSingleMonitor],
              ["Live Camera Proctor", requireCamera, setRequireCamera],
              ["Live Voice Proctor", requireMicrophone, setRequireMicrophone],
              ["Require Secure Browser (.exe)", requireSecureBrowser, setRequireSecureBrowser],
              ["Mobile Secondary Camera (QR)", requireMobileCam, setRequireMobileCam],
            ].map(([label, val, setter]) => (
              <label
                key={label as string}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={val as boolean}
                  onChange={(e) =>
                    (setter as (v: boolean) => void)(e.target.checked)
                  }
                  className="accent-brand-600"
                />
                {label as string}
              </label>
            ))}
          </div>

          <div className="mt-4">
            <div className="mb-2 text-xs font-medium text-slate-500">
              Select Coding Problems
            </div>
            <div className="flex flex-wrap gap-2">
              {problems.map((p) => {
                const checked = selectedProbs.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setSelectedProbs((prev) =>
                        checked
                          ? prev.filter((id) => id !== p.id)
                          : [...prev, p.id]
                      )
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      checked
                        ? "border-brand-500 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-slate-50 text-slate-500"
                    }`}
                  >
                    {p.title} ({p.difficulty})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {creating ? "Publishing..." : "Publish Live Exam"}
            </button>
          </div>
        </form>
      )}

      {/* Exam selector */}
      <div className="flex flex-wrap gap-2">
        {exams.map((ex) => (
          <button
            key={ex.id}
            onClick={() => {
              setSelectedExamId(ex.id);
              refreshMonitor(ex.id);
            }}
            className={`rounded-xl border px-4 py-2 text-left text-xs transition ${
              ex.id === currentExam?.id
                ? "border-brand-500 bg-blue-50 text-slate-950"
                : "border-slate-200 bg-white text-slate-500 hover:text-slate-950"
            }`}
          >
            <div className="font-semibold">{ex.title}</div>
            <div className="text-[11px] opacity-80">
              {ex.courseCode} · {ex.durationMin}m · Max {ex.maxStrikes} strikes
            </div>
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active / Recorded Attempts</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-950">
            {examAttempts.length}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
          <div className="flex items-center justify-between text-xs text-amber-800">
            <span>Human Review Needed</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-800">
            {humanReviewCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Flagged / Auto-Submitted</span>
            <ShieldAlert className="h-4 w-4 text-red-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-red-700">
            {flaggedCount}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Violations Logged</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-amber-700">
            {examViolations.length}
          </div>
        </div>
      </div>

      {/* Monitor table & Violation feed */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="mb-4 text-base font-bold text-slate-950">
            Live Candidate Integrity Board
          </h2>
          {examAttempts.length === 0 ? (
            <p className="text-sm text-slate-500">
              No student attempts recorded for this exam yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-3 pr-3 font-medium">Student</th>
                    <th className="pb-3 pr-3 font-medium">Status</th>
                    <th className="pb-3 pr-3 font-medium">Strikes</th>
                    <th className="pb-3 pr-3 font-medium">Risk</th>
                    <th className="pb-3 pr-3 font-medium">Score</th>
                    <th className="pb-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {examAttempts.map((att) => (
                    <tr key={att.id}>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-950">
                          {att.studentName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {att.rollNumber ?? "—"}
                        </div>
                        {(att.needsHumanReview || att.reviewStatus === "CLEARED" || att.reviewStatus === "DISQUALIFIED") && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {att.reviewStatus === "CLEARED" ? (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                Cleared
                              </span>
                            ) : att.reviewStatus === "DISQUALIFIED" ? (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                                Disqualified
                              </span>
                            ) : (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                Human Review
                              </span>
                            )}
                            {(att.voiceFlagCount ?? 0) > 0 && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                {att.voiceFlagCount} voice
                              </span>
                            )}
                            {(att.cameraFlagCount ?? 0) > 0 && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                {att.cameraFlagCount} cam
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            att.status === "IN_PROGRESS"
                              ? "bg-emerald-50 text-emerald-700"
                              : att.status === "FLAGGED"
                              ? "bg-amber-50 text-amber-700"
                              : att.status === "AUTO_SUBMITTED"
                              ? "bg-red-50 text-red-700"
                              : "bg-sky-50 text-sky-700"
                          }`}
                        >
                          {att.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-800">
                        {att.strikes}/{currentExam?.maxStrikes ?? 3}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`font-bold ${
                            att.riskScore >= 60
                              ? "text-red-600"
                              : att.riskScore >= 30
                              ? "text-amber-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {att.riskScore}%
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-700">
                        {att.score}/{att.maxScore}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(att.status === "IN_PROGRESS" ||
                            att.status === "FLAGGED") && (
                            <button
                              onClick={() => handleForceSubmit(att.id)}
                              className="rounded-lg border border-red-500/30 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-500/20"
                            >
                              Force Submit
                            </button>
                          )}
                          {att.needsHumanReview &&
                            att.reviewStatus !== "CLEARED" &&
                            att.reviewStatus !== "DISQUALIFIED" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewDecision(att.id, "CLEARED")
                                  }
                                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  Clear
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleReviewDecision(att.id, "DISQUALIFIED")
                                  }
                                  className="rounded-lg border border-red-300 bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                >
                                  Disqualify
                                </button>
                              </>
                            )}
                          {!att.needsHumanReview &&
                            att.status !== "IN_PROGRESS" &&
                            att.status !== "FLAGGED" && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Locked
                              </span>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="mb-4 text-base font-bold text-slate-950">
            Violation Telemetry Feed
          </h2>
          {examViolations.length === 0 ? (
            <p className="text-sm text-slate-500">
              No anti-cheat violations triggered yet.
            </p>
          ) : (
            <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
              {examViolations.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-red-700">{v.type}</span>
                    <div className="flex items-center gap-1">
                      {Boolean(v.metadata?.flaggedForHumanReview) && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Human Review
                        </span>
                      )}
                      <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                        {v.severity}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 text-slate-700">{v.message}</div>
                  {v.evidenceImage && (
                    <a
                      href={v.evidenceImage}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 block overflow-hidden rounded-lg border border-slate-200 bg-black"
                      title="Open captured screenshot proof"
                    >
                      <img
                        src={v.evidenceImage}
                        alt={`Evidence for ${v.type}`}
                        className="h-28 w-full object-cover"
                      />
                    </a>
                  )}
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {v.studentName} ({v.rollNumber ?? "—"})
                    </span>
                    <span>
                      {new Date(v.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
