"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ShieldCheck } from "lucide-react";

export function MobileCamClient({
  token,
  studentName,
  examTitle,
}: {
  token: string;
  studentName: string;
  examTitle: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const sendSnapshot = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 320, 240);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(0, 212, 320, 28);
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 11px monospace";
      ctx.fillText(`Mobile Desk Cam · ${new Date().toLocaleTimeString()}`, 8, 230);
      const image = canvas.toDataURL("image/jpeg", 0.55);

      try {
        const res = await fetch(`/api/proctor/mobile/${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image }),
        });
        if (res.ok) {
          const data = await res.json();
          setSentCount(data.count ?? 0);
        }
      } catch {
        // keep retrying on next interval
      }
    };

    const initial = window.setTimeout(sendSnapshot, 1200);
    const interval = window.setInterval(sendSnapshot, 6000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [active, token]);

  const startMobileCam = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setActive(true);
    } catch {
      setError("Camera permission denied. Please allow camera access on your phone.");
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-[#0f172a] px-4 py-8 text-white">
      <div className="rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          CodeSoch Mobile Desk Proctor
        </div>
        <h1 className="mt-2 text-xl font-bold">{examTitle}</h1>
        <p className="mt-1 text-xs text-slate-400">
          Candidate: <strong className="text-white">{studentName}</strong>
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-700 bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="h-56 w-full object-cover"
          />
        </div>

        {error && (
          <div className="mt-3 rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}

        {!active ? (
          <button
            type="button"
            onClick={startMobileCam}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            <Camera className="h-4 w-4" />
            Start Side/Desk Camera Stream
          </button>
        ) : (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Live Monitoring Active
            </span>
            <span className="font-mono">{sentCount} snaps sent</span>
          </div>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
          Place your phone to the side or slightly behind you showing your desk,
          hands, and laptop screen. Keep this page open until you submit your exam.
        </p>
      </div>
    </div>
  );
}
