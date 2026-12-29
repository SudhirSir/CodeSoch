"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Eye,
  Mic,
  MicOff,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { ViolationSeverity, ViolationType } from "@/lib/types";

export interface LiveMediaProctorProps {
  active: boolean;
  requireCamera: boolean;
  requireMicrophone: boolean;
  existingStream?: MediaStream | null;
  onViolation: (payload: {
    type: ViolationType;
    severity: ViolationSeverity;
    message: string;
    evidenceImage?: string;
    metadata?: Record<string, unknown>;
    countAsStrike: boolean;
  }) => void;
}

/**
 * Autocorrelation-based Fundamental Frequency (F0 / Pitch) estimator.
 * Returns { f0Hz, periodicity } where periodicity in [0..1] distinguishes
 * harmonic human vowels from non-human broadband noise (barks/claps/fans/clicks).
 */
function estimatePitchF0(
  buf: Float32Array,
  sampleRate: number
): { f0Hz: number; periodicity: number } {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.008) return { f0Hz: 0, periodicity: 0 };

  const minLag = Math.floor(sampleRate / 340); // max ~340 Hz human fundamental
  const maxLag = Math.min(Math.floor(n / 2), Math.floor(sampleRate / 75)); // min ~75 Hz
  let bestLag = -1;
  let bestCorr = 0;

  // Energy normalization (normalized autocorrelation)
  let energy0 = 0;
  for (let i = 0; i < n - maxLag; i++) energy0 += buf[i] * buf[i];
  if (energy0 < 1e-6) return { f0Hz: 0, periodicity: 0 };

  for (let lag = minLag; lag <= maxLag; lag++) {
    let cross = 0;
    let energyLag = 0;
    for (let i = 0; i < n - maxLag; i++) {
      const a = buf[i];
      const b = buf[i + lag];
      cross += a * b;
      energyLag += b * b;
    }
    const denom = Math.sqrt(energy0 * energyLag);
    const corr = denom > 0 ? cross / denom : 0;
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag <= 0) return { f0Hz: 0, periodicity: 0 };
  return { f0Hz: sampleRate / bestLag, periodicity: bestCorr };
}

/**
 * Computes a volume-invariant L2-normalized 12-band Mel-scale log-energy
 * speaker timbre embedding from FFT magnitude bins.
 */
function computeMelEmbedding(
  freqData: Float32Array,
  sampleRate: number,
  fftSize: number
): number[] {
  const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
  const melToHz = (mel: number) => 700 * (Math.pow(10, mel / 2595) - 1);

  const numBands = 12;
  const minMel = hzToMel(100);
  const maxMel = hzToMel(3400);
  const binHz = sampleRate / fftSize;

  const vec: number[] = [];
  for (let b = 0; b < numBands; b++) {
    const fLow = melToHz(minMel + ((maxMel - minMel) * b) / numBands);
    const fHigh = melToHz(minMel + ((maxMel - minMel) * (b + 1)) / numBands);
    const startBin = Math.max(1, Math.floor(fLow / binHz));
    const endBin = Math.min(freqData.length - 1, Math.ceil(fHigh / binHz));
    let sum = 0;
    let count = 0;
    for (let i = startBin; i <= endBin; i++) {
      // freqData is dB (e.g. -100..0); shift to positive energy
      sum += Math.max(0, freqData[i] + 100);
      count++;
    }
    vec.push(count > 0 ? sum / count : 0);
  }

  // Mean-center + L2 normalize (invariant to microphone gain/volume!)
  const mean = vec.reduce((a, b) => a + b, 0) / numBands;
  const centered = vec.map((v) => v - mean);
  const norm = Math.sqrt(centered.reduce((a, b) => a + b * b, 0)) || 1;
  return centered.map((v) => v / norm);
}

function cosineDistance(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return Math.max(0, 1 - dot);
}

export function LiveMediaProctor({
  active,
  requireCamera,
  requireMicrophone,
  existingStream,
  onViolation,
}: LiveMediaProctorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ownsStreamRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastReportRef = useRef<Record<string, number>>({});
  const callbackRef = useRef(onViolation);
  callbackRef.current = onViolation;

  const [camStatus, setCamStatus] = useState<"INIT" | "OK" | "BLOCKED">("INIT");
  const [micStatus, setMicStatus] = useState<"INIT" | "OK" | "BLOCKED">("INIT");
  const [mlMode, setMlMode] = useState<"LOADING" | "MEDIAPIPE" | "ERROR">("LOADING");
  const [faceCount, setFaceCount] = useState<number>(1);
  const [gazeLabel, setGazeLabel] = useState<string>("Iris: OK");
  const [audioPct, setAudioPct] = useState<number>(0);
  const [pitchLabel, setPitchLabel] = useState<string>("—");
  const [voiceBanner, setVoiceBanner] = useState<string | null>(null);
  const [flaggedReview, setFlaggedReview] = useState(false);

  const captureEvidence = (): string | undefined => {
    try {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return undefined;
      const snap = document.createElement("canvas");
      snap.width = 320;
      snap.height = 240;
      const ctx = snap.getContext("2d");
      if (!ctx) return undefined;
      ctx.drawImage(video, 0, 0, 320, 240);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(0, 212, 320, 28);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`CodeSoch Proof · ${new Date().toLocaleTimeString()}`, 8, 230);
      return snap.toDataURL("image/jpeg", 0.58);
    } catch {
      return undefined;
    }
  };

  const report = (
    type: ViolationType,
    severity: ViolationSeverity,
    message: string,
    countAsStrike: boolean,
    metadata?: Record<string, unknown>,
    cooldownMs = 10000,
    withEvidence = true
  ) => {
    const now = Date.now();
    const last = lastReportRef.current[type] ?? 0;
    if (now - last < cooldownMs) return;
    lastReportRef.current[type] = now;
    const evidenceImage = withEvidence ? captureEvidence() : undefined;
    callbackRef.current({
      type,
      severity,
      message,
      evidenceImage,
      countAsStrike,
      metadata,
    });
  };

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let videoInterval: number | undefined;
    let audioInterval: number | undefined;
    let landmarker: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number
      ) => {
        faceLandmarks: Array<Array<{ x: number; y: number; z: number }>>;
        faceBlendshapes?: Array<{
          categories: Array<{ categoryName: string; score: number }>;
        }>;
      };
      close: () => void;
    } | null = null;
    let objDetector: {
      detectForVideo: (
        video: HTMLVideoElement,
        timestampMs: number
      ) => {
        detections: Array<{
          categories: Array<{ categoryName: string; score: number }>;
        }>;
      };
      close: () => void;
    } | null = null;

    const noFaceStart = { value: null as number | null };
    const lookAwayStart = { value: null as number | null };
    const darkFrameStart = { value: null as number | null };
    const voiceStart = { value: null as number | null };

    // Online 2-speaker clustering state (12-band Mel embeddings + F0 pitch)
    let speakerA: { emb: number[]; f0: number; count: number; lastTs: number } | null = null;
    let speakerB: { emb: number[]; f0: number; count: number; lastTs: number } | null = null;
    let lastVideoTs = 0;
    // Neutral iris gaze baseline (auto-calibrated per user/camera angle)
    let baseIrisX: number | null = null;
    let baseIrisY: number | null = null;
    let irisCalibCount = 0;
    let irisSumX = 0;
    let irisSumY = 0;

    const stopAll = () => {
      if (videoInterval) window.clearInterval(videoInterval);
      if (audioInterval) window.clearInterval(audioInterval);
      try {
        landmarker?.close();
      } catch {
        // ignore
      }
      try {
        objDetector?.close();
      } catch {
        // ignore
      }
      landmarker = null;
      objDetector = null;
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (ownsStreamRef.current && streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      streamRef.current = null;
      ownsStreamRef.current = false;
    };

    const startProctor = async () => {
      if (!requireCamera && !requireMicrophone) return;

      let stream: MediaStream | null = existingStream ?? null;
      if (!stream || stream.getTracks().every((t) => t.readyState === "ended")) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: requireCamera
              ? { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
              : false,
            audio: requireMicrophone
              ? {
                  echoCancellation: true,
                  noiseSuppression: false,
                  autoGainControl: true,
                }
              : false,
          });
          ownsStreamRef.current = true;
        } catch {
          if (cancelled) return;
          if (requireCamera) {
            setCamStatus("BLOCKED");
            report(
              "CAMERA_BLOCKED",
              "HIGH",
              "Camera access denied or unavailable.",
              true,
              { flaggedForHumanReview: true },
              20000,
              false
            );
          }
          if (requireMicrophone) {
            setMicStatus("BLOCKED");
            report(
              "MIC_BLOCKED",
              "HIGH",
              "Microphone access denied or unavailable.",
              true,
              { flaggedForHumanReview: true },
              20000,
              false
            );
          }
          setFlaggedReview(true);
          return;
        }
      }

      if (cancelled || !stream) {
        if (ownsStreamRef.current && stream) {
          stream.getTracks().forEach((t) => t.stop());
        }
        return;
      }
      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0];
      const audioTrack = stream.getAudioTracks()[0];

      if (requireCamera && videoTrack) {
        setCamStatus("OK");
        videoTrack.onended = () => {
          setCamStatus("BLOCKED");
          setFlaggedReview(true);
          report(
            "CAMERA_BLOCKED",
            "HIGH",
            "Camera disconnected during exam.",
            true,
            { flaggedForHumanReview: true },
            20000,
            false
          );
        };
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      }

      if (requireMicrophone && audioTrack) {
        setMicStatus("OK");
        audioTrack.onended = () => {
          setMicStatus("BLOCKED");
          setFlaggedReview(true);
          report(
            "MIC_BLOCKED",
            "HIGH",
            "Microphone disconnected during exam.",
            true,
            { flaggedForHumanReview: true },
            20000,
            false
          );
        };
      }

      // ─── 1. LOCAL MEDIAPIPE FACELANDMARKER (478 landmarks + IRIS + 52 Blendshapes) ───
      if (requireCamera && videoTrack && videoTrack.readyState === "live") {
        try {
          setMlMode("LOADING");
          const vision = await import("@mediapipe/tasks-vision");
          const filesetResolver = await vision.FilesetResolver.forVisionTasks(
            "/mediapipe/wasm"
          );
          const created = await vision.FaceLandmarker.createFromOptions(
            filesetResolver,
            {
              baseOptions: {
                modelAssetPath: "/mediapipe/face_landmarker.task",
                delegate: "GPU",
              },
              outputFaceBlendshapes: true,
              runningMode: "VIDEO",
              numFaces: 5,
              minFaceDetectionConfidence: 0.35,
              minFacePresenceConfidence: 0.35,
              minTrackingConfidence: 0.35,
            }
          ).catch(async () => {
            return vision.FaceLandmarker.createFromOptions(filesetResolver, {
              baseOptions: {
                modelAssetPath: "/mediapipe/face_landmarker.task",
                delegate: "CPU",
              },
              outputFaceBlendshapes: true,
              runningMode: "VIDEO",
              numFaces: 5,
              minFaceDetectionConfidence: 0.35,
              minFacePresenceConfidence: 0.35,
              minTrackingConfidence: 0.35,
            });
          });

          // Load full-body ObjectDetector alongside FaceLandmarker to catch
          // background students seated behind the candidate + cell phones!
          const createdObj = await vision.ObjectDetector.createFromOptions(
            filesetResolver,
            {
              baseOptions: {
                modelAssetPath: "/mediapipe/efficientdet_lite0.tflite",
                delegate: "GPU",
              },
              runningMode: "VIDEO",
              scoreThreshold: 0.28,
              maxResults: 10,
            }
          ).catch(async () => {
            return vision.ObjectDetector.createFromOptions(filesetResolver, {
              baseOptions: {
                modelAssetPath: "/mediapipe/efficientdet_lite0.tflite",
                delegate: "CPU",
              },
              runningMode: "VIDEO",
              scoreThreshold: 0.28,
              maxResults: 10,
            });
          }).catch(() => null);

          if (!cancelled) {
            landmarker = created;
            objDetector = createdObj;
            setMlMode("MEDIAPIPE");
          } else {
            created.close();
            createdObj?.close();
          }
        } catch (err) {
          console.error("[MediaPipe FaceLandmarker] init failed:", err);
          if (!cancelled) setMlMode("ERROR");
        }

        videoInterval = window.setInterval(() => {
          const video = videoRef.current;
          if (!video || video.readyState < 2 || video.videoWidth === 0) return;

          // Covered / black camera check
          const canvas = canvasRef.current;
          if (canvas) {
            canvas.width = 64;
            canvas.height = 48;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, 64, 48);
              const img = ctx.getImageData(0, 0, 64, 48).data;
              let lumaSum = 0;
              for (let i = 0; i < img.length; i += 16) {
                lumaSum += 0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2];
              }
              const avgLuma = lumaSum / (img.length / 16);
              if (avgLuma < 14) {
                if (!darkFrameStart.value) darkFrameStart.value = Date.now();
                if (Date.now() - darkFrameStart.value > 3000) {
                  setGazeLabel("Cam Blocked");
                  setFlaggedReview(true);
                  report(
                    "CAMERA_BLOCKED",
                    "HIGH",
                    "Camera lens covered or black frame detected. Proof captured.",
                    true,
                    { avgLuma: Math.round(avgLuma), flaggedForHumanReview: true },
                    12000,
                    true
                  );
                }
                return;
              } else {
                darkFrameStart.value = null;
              }
            }
          }

          if (!landmarker) return;

          try {
            const nowMs = Math.max(performance.now(), lastVideoTs + 1);
            lastVideoTs = nowMs;

            // 1. Face count + Iris landmarks
            const res = landmarker.detectForVideo(video, nowMs);
            const faceCnt = res.faceLandmarks.length;

            // 2. Full-body background person + cell phone detection
            let personCnt = 0;
            let phoneDetected = false;
            if (objDetector) {
              try {
                const objRes = objDetector.detectForVideo(video, nowMs);
                for (const det of objRes.detections) {
                  const cat = det.categories[0];
                  if (!cat) continue;
                  const name = cat.categoryName.toLowerCase();
                  if (name === "person" && cat.score >= 0.28) personCnt += 1;
                  if (name === "cell phone" && cat.score >= 0.35) phoneDetected = true;
                }
              } catch {
                // keep face detection running
              }
            }

            const totalPersons = Math.max(faceCnt, personCnt);
            setFaceCount(totalPersons);

            if (phoneDetected) {
              setFlaggedReview(true);
              report(
                "PHONE_DETECTED",
                "CRITICAL",
                "Cell phone detected in camera frame! Screenshot proof captured for human review.",
                true,
                {
                  detectedObject: "cell phone",
                  model: "MediaPipe-EfficientDet-Lite0",
                  flaggedForHumanReview: true,
                },
                10000,
                true
              );
            }

            if (totalPersons === 0) {
              lookAwayStart.value = null;
              setGazeLabel("Eyes: —");
              if (!noFaceStart.value) noFaceStart.value = Date.now();
              if (Date.now() - noFaceStart.value > 3000) {
                setFlaggedReview(true);
                report(
                  "NO_FACE_DETECTED",
                  "HIGH",
                  "Candidate left camera frame (no person/face visible for >3s).",
                  true,
                  { model: "MediaPipe-DualML", flaggedForHumanReview: true },
                  12000,
                  true
                );
              }
              return;
            }

            if (totalPersons >= 2) {
              noFaceStart.value = null;
              lookAwayStart.value = null;
              // Do NOT overwrite gaze badge with person count (top-right badge already shows person count!)
              setGazeLabel(faceCnt === 0 ? "Eyes: —" : "Eyes: Tracked");
              setFlaggedReview(true);
              report(
                "MULTIPLE_PERSONS_DETECTED",
                "CRITICAL",
                `${totalPersons} persons detected in camera frame (${faceCnt} face(s), ${personCnt} body/background person(s)).`,
                true,
                {
                  faceCount: faceCnt,
                  bodyCount: personCnt,
                  totalPersons,
                  model: "MediaPipe-FaceLandmarker + EfficientDet-Lite0",
                  flaggedForHumanReview: true,
                },
                10000,
                true
              );
              return;
            }

            if (faceCnt === 0) {
              setGazeLabel("Eyes: Hidden");
              return;
            }

            // Single face → AUTO-CALIBRATED EYEBALL / IRIS GAZE TRACKING (X + Y + Blendshapes)
            noFaceStart.value = null;
            const lm = res.faceLandmarks[0];
            const bs = res.faceBlendshapes?.[0]?.categories ?? [];
            const getBs = (name: string) =>
              bs.find((c) => c.categoryName === name)?.score ?? 0;

            const lookLeftScore =
              (getBs("eyeLookOutLeft") + getBs("eyeLookInRight")) / 2;
            const lookRightScore =
              (getBs("eyeLookInLeft") + getBs("eyeLookOutRight")) / 2;
            const lookUpScore =
              (getBs("eyeLookUpLeft") + getBs("eyeLookUpRight")) / 2;
            const lookDownScore =
              (getBs("eyeLookDownLeft") + getBs("eyeLookDownRight")) / 2;

            // Iris ratios inside LEFT eye socket:
            // Horizontal: 33 (outer corner), 133 (inner corner), 468 (iris center)
            // Vertical:   159 (upper lid), 145 (lower lid), 468 (iris center)
            let irisRatioX = 0.5;
            let irisRatioY = 0.5;
            if (lm.length > 473) {
              const lOuter = lm[33];
              const lInner = lm[133];
              const lTop = lm[159];
              const lBot = lm[145];
              const lIris = lm[468];
              const spanX = Math.max(0.001, Math.abs(lInner.x - lOuter.x));
              const spanY = Math.max(0.001, Math.abs(lBot.y - lTop.y));
              irisRatioX = (lIris.x - Math.min(lOuter.x, lInner.x)) / spanX;
              irisRatioY = (lIris.y - Math.min(lTop.y, lBot.y)) / spanY;
            }

            // Auto-calibrate neutral eye position over first 4 centered frames
            if (irisCalibCount < 4) {
              irisSumX += irisRatioX;
              irisSumY += irisRatioY;
              irisCalibCount += 1;
              baseIrisX = irisSumX / irisCalibCount;
              baseIrisY = irisSumY / irisCalibCount;
              setGazeLabel("Eyes: Calib");
              return;
            }

            const dx = irisRatioX - (baseIrisX ?? 0.5);
            const dy = irisRatioY - (baseIrisY ?? 0.5);

            // Real-world calibrated thresholds (detects eyeball glances even with head still!)
            let direction: string | null = null;
            if (lookLeftScore >= 0.28 || dx >= 0.085) direction = "Left";
            else if (lookRightScore >= 0.28 || dx <= -0.085) direction = "Right";
            else if (lookDownScore >= 0.30 || dy >= 0.11) direction = "Down";
            else if (lookUpScore >= 0.28 || dy <= -0.11) direction = "Up";

            if (direction) {
              setGazeLabel(`Eyes: ${direction}`);
              if (!lookAwayStart.value) lookAwayStart.value = Date.now();
              const awaySec = ((Date.now() - lookAwayStart.value) / 1000).toFixed(1);
              if (Date.now() - lookAwayStart.value > 1400) {
                report(
                  "LOOKING_AWAY_DETECTED",
                  "MEDIUM",
                  `Eyeball movement detected: looking ${direction} for ${awaySec}s (iris ΔX=${dx >= 0 ? "+" : ""}${dx.toFixed(2)}, ΔY=${dy >= 0 ? "+" : ""}${dy.toFixed(2)}).`,
                  true,
                  {
                    direction,
                    awaySec: Number(awaySec),
                    irisDeltaX: Number(dx.toFixed(3)),
                    irisDeltaY: Number(dy.toFixed(3)),
                    lookLeftScore: Number(lookLeftScore.toFixed(2)),
                    lookRightScore: Number(lookRightScore.toFixed(2)),
                    lookDownScore: Number(lookDownScore.toFixed(2)),
                    lookUpScore: Number(lookUpScore.toFixed(2)),
                    model: "MediaPipe-Iris-478",
                  },
                  9000,
                  true
                );
              }
            } else {
              lookAwayStart.value = null;
              setGazeLabel("Eyes: OK");
            }
          } catch {
            // transient frame skip
          }
        }, 450);
      }

      // ─── 2. REAL AUDIO ML: Autocorrelation F0 Pitch + Mel Speaker Cosine Clustering ───
      if (requireMicrophone && audioTrack && audioTrack.readyState === "live") {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const audioCtx = new AudioCtx();
          audioCtxRef.current = audioCtx;
          if (audioCtx.state === "suspended") {
            await audioCtx.resume().catch(() => {});
          }

          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 2048;
          analyser.smoothingTimeConstant = 0.25;
          source.connect(analyser);

          const timeBuf = new Float32Array(analyser.fftSize);
          const freqDb = new Float32Array(analyser.frequencyBinCount);

          audioInterval = window.setInterval(() => {
            if (audioCtx.state === "suspended") {
              audioCtx.resume().catch(() => {});
            }
            analyser.getFloatTimeDomainData(timeBuf);
            analyser.getFloatFrequencyData(freqDb);

            let sq = 0;
            for (let i = 0; i < timeBuf.length; i++) sq += timeBuf[i] * timeBuf[i];
            const rms = Math.sqrt(sq / timeBuf.length);
            setAudioPct(Math.min(100, Math.round(rms * 650)));

            const { f0Hz, periodicity } = estimatePitchF0(timeBuf, audioCtx.sampleRate);
            const now = Date.now();

            // Expire old speaker clusters after 15s of silence
            if (speakerA && now - speakerA.lastTs > 15000) speakerA = null;
            if (speakerB && now - speakerB.lastTs > 15000) speakerB = null;

            // Human-voiced speech gate tuned for real laptop mics with room echo:
            // Periodic harmonic pitch (75–330 Hz) + periodicity >= 0.28 rejects
            // unpitched clicks, keyboard taps, claps, door slams & white fan noise!
            const isVoicedHuman =
              rms > 0.008 &&
              f0Hz >= 75 &&
              f0Hz <= 330 &&
              periodicity >= 0.28;

            if (isVoicedHuman) {
              setPitchLabel(`${Math.round(f0Hz)} Hz`);
              if (!voiceStart.value) voiceStart.value = now;

              const emb = computeMelEmbedding(
                freqDb,
                audioCtx.sampleRate,
                analyser.fftSize
              );

              if (!speakerA) {
                speakerA = { emb, f0: f0Hz, count: 1, lastTs: now };
              } else {
                const distA = cosineDistance(emb, speakerA.emb);
                const pitchDiffA = Math.abs(f0Hz - speakerA.f0);

                // Distinct human speaker if timbre cosine distance > 0.10 OR pitch differs > 35 Hz
                const isSameAsA = distA <= 0.1 && pitchDiffA <= 35;

                if (isSameAsA) {
                  speakerA.emb = speakerA.emb.map((v, i) => v * 0.8 + emb[i] * 0.2);
                  speakerA.f0 = speakerA.f0 * 0.8 + f0Hz * 0.2;
                  speakerA.count += 1;
                  speakerA.lastTs = now;
                } else {
                  if (!speakerB) {
                    speakerB = { emb, f0: f0Hz, count: 1, lastTs: now };
                  } else {
                    speakerB.emb = speakerB.emb.map((v, i) => v * 0.75 + emb[i] * 0.25);
                    speakerB.f0 = speakerB.f0 * 0.75 + f0Hz * 0.25;
                    speakerB.count += 1;
                    speakerB.lastTs = now;
                  }

                  if (speakerB.count >= 2 && speakerA.count >= 1) {
                    setVoiceBanner("2 Human Speakers Detected!");
                    setFlaggedReview(true);
                    report(
                      "MULTIPLE_VOICES_DETECTED",
                      "CRITICAL",
                      `Multiple human voices detected: Speaker 1 (~${Math.round(speakerA.f0)} Hz) & Speaker 2 (~${Math.round(speakerB.f0)} Hz, timbre Δ=${distA.toFixed(2)}).`,
                      true,
                      {
                        speakerAF0Hz: Math.round(speakerA.f0),
                        speakerBF0Hz: Math.round(speakerB.f0),
                        cosineDistance: Number(distA.toFixed(3)),
                        periodicity: Number(periodicity.toFixed(2)),
                        model: "Autocorrelation-F0 + 12-Mel-Cosine",
                        flaggedForHumanReview: true,
                      },
                      10000,
                      true
                    );
                  }
                }
              }

              if (now - voiceStart.value > 2200 && !speakerB) {
                setVoiceBanner(`Human voice (${Math.round(f0Hz)} Hz)`);
                report(
                  "VOICE_ACTIVITY_DETECTED",
                  "MEDIUM",
                  `Sustained human speech detected (~${Math.round(f0Hz)} Hz).`,
                  true,
                  {
                    f0Hz: Math.round(f0Hz),
                    periodicity: Number(periodicity.toFixed(2)),
                    model: "Autocorrelation-F0",
                  },
                  14000,
                  true
                );
              }
            } else {
              voiceStart.value = null;
              if (rms > 0.025) {
                setPitchLabel("noise");
                if (!voiceBanner) {
                  setVoiceBanner("Non-human sound ignored");
                  window.setTimeout(() => {
                    setVoiceBanner((curr) =>
                      curr === "Non-human sound ignored" ? null : curr
                    );
                  }, 1400);
                }
              } else {
                setPitchLabel("—");
                if (
                  voiceBanner &&
                  voiceBanner !== "Non-human sound ignored" &&
                  (!speakerA || now - speakerA.lastTs > 3500) &&
                  (!speakerB || now - speakerB.lastTs > 3500)
                ) {
                  setVoiceBanner(null);
                }
              }
            }
          }, 220);
        } catch {
          setMicStatus("BLOCKED");
        }
      }
    };

    startProctor();

    return () => {
      cancelled = true;
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, requireCamera, requireMicrophone]);

  if (!active || (!requireCamera && !requireMicrophone)) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 w-64 overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d1117]/95 text-slate-100 shadow-2xl backdrop-blur">
      {requireCamera && (
        <div className="relative h-36 w-full bg-black">
          <video
            ref={videoRef}
            muted
            playsInline
            autoPlay
            className="h-full w-full -scale-x-100 object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {camStatus !== "OK" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-xs text-red-300">
              <CameraOff className="mb-1 h-5 w-5" />
              {camStatus === "INIT" ? "Starting camera..." : "Camera blocked"}
            </div>
          )}

          {/* Real ML status badges */}
          <div className="absolute left-2 right-2 top-2 flex items-center justify-between gap-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                mlMode === "MEDIAPIPE"
                  ? "bg-black/75 text-emerald-300"
                  : mlMode === "LOADING"
                  ? "bg-black/75 text-amber-300"
                  : "bg-red-700/90 text-white"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  mlMode === "MEDIAPIPE"
                    ? "animate-pulse bg-emerald-400"
                    : "bg-amber-400"
                }`}
              />
              {mlMode === "MEDIAPIPE"
                ? "LIVE"
                : mlMode === "LOADING"
                ? "INIT..."
                : "OFFLINE"}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                faceCount >= 2 || faceCount === 0
                  ? "bg-red-600 text-white"
                  : "bg-black/75 text-slate-200"
              }`}
            >
              <Users className="h-2.5 w-2.5" />
              {faceCount} {faceCount === 1 ? "person" : "persons"}
            </span>
          </div>

          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                gazeLabel === "Iris: OK"
                  ? "bg-black/75 text-emerald-300"
                  : "bg-amber-600 text-white"
              }`}
            >
              <Eye className="h-2.5 w-2.5" />
              {gazeLabel}
            </span>
            {camStatus === "OK" && (
              <Camera className="h-3 w-3 text-emerald-300 drop-shadow" />
            )}
          </div>
        </div>
      )}

      {/* Voice Monitor Footer */}
      <div className="space-y-1.5 p-2.5">
        {requireMicrophone && (
          <div className="flex items-center gap-2">
            {micStatus === "OK" ? (
              <Mic className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <MicOff className="h-3.5 w-3.5 shrink-0 text-red-400" />
            )}
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  voiceBanner?.includes("2 Human")
                    ? "bg-red-500"
                    : audioPct > 30
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                }`}
                style={{ width: `${audioPct}%` }}
              />
            </div>
            <span className="w-11 text-right font-mono text-[10px] text-slate-400">
              {micStatus === "OK" ? pitchLabel : "OFF"}
            </span>
          </div>
        )}

        {voiceBanner && (
          <div
            className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
              voiceBanner.includes("2 Human")
                ? "bg-red-500/20 text-red-200"
                : voiceBanner.includes("ignored")
                ? "bg-slate-800 text-slate-300"
                : "bg-amber-500/20 text-amber-200"
            }`}
          >
            {voiceBanner}
          </div>
        )}

        {flaggedReview && (
          <div className="flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-1 text-[10px] font-medium text-amber-200">
            <ShieldAlert className="h-3 w-3 shrink-0" />
            Flagged for Human Review
          </div>
        )}
      </div>
    </div>
  );
}
