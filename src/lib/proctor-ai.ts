/**
 * CodeSoch — Explainable AI Proctoring & Integrity Pipeline
 * Combines weighted multi-modal signals (Camera, Eye/Gaze Movement,
 * Human Voice, Screen/Tab Activity, and Anti-Script/Auto-Typer Telemetry)
 * into a transparent Risk % prediction and Human Review recommendation.
 */

import type { ProctorViolation, ViolationType } from "./types";

export type IntegrityVerdict =
  | "CLEAN"
  | "LOW_RISK"
  | "NEEDS_HUMAN_REVIEW"
  | "HIGH_RISK_CHEATING";

export interface ProctorSignalBreakdown {
  category: "Camera & Persons" | "Eye / Gaze Tracking" | "Human Voice" | "Screen & Tab Lock" | "Script / Auto-Typer";
  count: number;
  weightPct: number;
  contributionPct: number;
}

export interface ProctorAIPrediction {
  riskPct: number; // 0 - 100
  verdict: IntegrityVerdict;
  needsHumanReview: boolean;
  eyeballEvents: number;
  gazeDirections: Record<string, number>;
  evidenceCount: number;
  signals: ProctorSignalBreakdown[];
  summary: string;
  recommendation: string;
}

const EVENT_SCORE: Partial<Record<ViolationType, number>> = {
  MULTIPLE_PERSONS_DETECTED: 36,
  PHONE_DETECTED: 35,
  MULTIPLE_VOICES_DETECTED: 34,
  SYNTHETIC_INPUT_DETECTED: 42,
  AUTO_TYPER_DETECTED: 38,
  MULTIPLE_DEVICE_LOGIN: 38,
  IP_CHANGED: 20,
  SCREEN_SHARE_STOPPED: 30,
  PARTIAL_SCREEN_SHARE: 22,
  DEVTOOLS_OPENED: 26,
  CAMERA_BLOCKED: 24,
  NO_FACE_DETECTED: 20,
  MIC_BLOCKED: 18,
  TAB_SWITCH: 15,
  WINDOW_BLUR: 14,
  FULLSCREEN_EXIT: 16,
  SCREEN_SHARE_ATTEMPT: 22,
  LOOKING_AWAY_DETECTED: 11,
  VOICE_ACTIVITY_DETECTED: 10,
  COPY_PASTE_ATTEMPT: 14,
  EXTENSION_DETECTED: 12,
  MULTI_MONITOR_DETECTED: 14,
  SHORTCUT_BLOCKED: 8,
  CONTEXT_MENU_BLOCKED: 3,
  HEARTBEAT_TIMEOUT: 12,
};

export function runProctorAIPipeline(
  violations: ProctorViolation[]
): ProctorAIPrediction {
  let cameraPts = 0;
  let eyePts = 0;
  let voicePts = 0;
  let screenPts = 0;
  let scriptPts = 0;

  let cameraCnt = 0;
  let eyeCnt = 0;
  let voiceCnt = 0;
  let screenCnt = 0;
  let scriptCnt = 0;
  let evidenceCount = 0;
  const gazeDirections: Record<string, number> = {};

  for (const v of violations) {
    const pts = EVENT_SCORE[v.type] ?? 10;
    if (v.evidenceImage) evidenceCount += 1;

    switch (v.type) {
      case "MULTIPLE_PERSONS_DETECTED":
      case "PHONE_DETECTED":
      case "NO_FACE_DETECTED":
      case "CAMERA_BLOCKED":
        cameraPts += pts;
        cameraCnt += 1;
        break;
      case "LOOKING_AWAY_DETECTED": {
        eyePts += pts;
        eyeCnt += 1;
        const dir = String(v.metadata?.direction ?? "off-center");
        gazeDirections[dir] = (gazeDirections[dir] ?? 0) + 1;
        break;
      }
      case "MULTIPLE_VOICES_DETECTED":
      case "VOICE_ACTIVITY_DETECTED":
      case "MIC_BLOCKED":
        voicePts += pts;
        voiceCnt += 1;
        break;
      case "SYNTHETIC_INPUT_DETECTED":
      case "AUTO_TYPER_DETECTED":
        scriptPts += pts;
        scriptCnt += 1;
        break;
      default:
        screenPts += pts;
        screenCnt += 1;
        break;
    }
  }

  // Cap individual channel saturation so total remains a meaningful 0–100% probability proxy
  const rawTotal =
    Math.min(45, cameraPts) +
    Math.min(28, eyePts) +
    Math.min(40, voicePts) +
    Math.min(40, screenPts) +
    Math.min(55, scriptPts);

  const riskPct = Math.min(100, Math.round(rawTotal));

  const hasCriticalReviewFlag = violations.some(
    (v) =>
      v.type === "MULTIPLE_VOICES_DETECTED" ||
      v.type === "MULTIPLE_PERSONS_DETECTED" ||
      v.type === "SYNTHETIC_INPUT_DETECTED" ||
      v.type === "AUTO_TYPER_DETECTED" ||
      v.type === "SCREEN_SHARE_STOPPED" ||
      v.type === "CAMERA_BLOCKED" ||
      v.type === "NO_FACE_DETECTED"
  );

  let verdict: IntegrityVerdict = "CLEAN";
  let summary = "No integrity anomalies detected across camera, voice, gaze, or screen telemetry.";
  let recommendation = "Auto-clear eligible.";

  if (riskPct >= 70 || scriptCnt >= 1) {
    verdict = "HIGH_RISK_CHEATING";
    summary = "Strong multi-signal cheating indicators detected (e.g., scripted input, multiple persons/voices, or repeated screen/lock violations).";
    recommendation = "Hold result and escalate for mandatory Human Review with captured screenshot proofs.";
  } else if (riskPct >= 35 || hasCriticalReviewFlag) {
    verdict = "NEEDS_HUMAN_REVIEW";
    summary = "Suspicious camera, eye-gaze, voice, or screen activity was recorded during the session.";
    recommendation = "Faculty/Admin should inspect captured proofs & telemetry before finalizing the score.";
  } else if (riskPct > 0) {
    verdict = "LOW_RISK";
    summary = "Minor isolated events detected (likely brief distraction or environment shift).";
    recommendation = "Spot-check only if required.";
  }

  const signals: ProctorSignalBreakdown[] = [
    {
      category: "Camera & Persons",
      count: cameraCnt,
      weightPct: 30,
      contributionPct: Math.min(45, cameraPts),
    },
    {
      category: "Eye / Gaze Tracking",
      count: eyeCnt,
      weightPct: 15,
      contributionPct: Math.min(28, eyePts),
    },
    {
      category: "Human Voice",
      count: voiceCnt,
      weightPct: 20,
      contributionPct: Math.min(40, voicePts),
    },
    {
      category: "Screen & Tab Lock",
      count: screenCnt,
      weightPct: 15,
      contributionPct: Math.min(40, screenPts),
    },
    {
      category: "Script / Auto-Typer",
      count: scriptCnt,
      weightPct: 20,
      contributionPct: Math.min(55, scriptPts),
    },
  ];

  return {
    riskPct,
    verdict,
    needsHumanReview:
      verdict === "NEEDS_HUMAN_REVIEW" || verdict === "HIGH_RISK_CHEATING",
    eyeballEvents: eyeCnt,
    gazeDirections,
    evidenceCount,
    signals,
    summary,
    recommendation,
  };
}
