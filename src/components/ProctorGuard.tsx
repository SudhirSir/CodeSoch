"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Maximize2, ShieldAlert } from "lucide-react";
import {
  detectDevToolsHeuristic,
  detectInjectedExtensions,
  detectMultiMonitor,
  requestExamFullscreen,
} from "@/lib/anticheat";
import type { ViolationSeverity, ViolationType } from "@/lib/types";

interface ProctorGuardProps {
  active: boolean;
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
  detectExtensions: boolean;
  detectScreenShare: boolean;
  requireSingleMonitor: boolean;
  onViolation: (payload: {
    type: ViolationType;
    severity: ViolationSeverity;
    message: string;
    metadata?: Record<string, unknown>;
    countAsStrike: boolean;
  }) => void;
}

export function ProctorGuard({
  active,
  requireFullscreen,
  blockCopyPaste,
  detectExtensions,
  detectScreenShare,
  requireSingleMonitor,
  onViolation,
}: ProctorGuardProps) {
  const [fullscreenLost, setFullscreenLost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const blurStartRef = useRef<number | null>(null);
  const lastReportRef = useRef<Record<string, number>>({});
  const callbackRef = useRef(onViolation);
  callbackRef.current = onViolation;

  const report = (
    type: ViolationType,
    severity: ViolationSeverity,
    message: string,
    countAsStrike = true,
    metadata?: Record<string, unknown>,
    cooldownMs = 3500
  ) => {
    const now = Date.now();
    const last = lastReportRef.current[type] ?? 0;
    if (now - last < cooldownMs) return;
    lastReportRef.current[type] = now;

    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 4500);

    callbackRef.current({ type, severity, message, countAsStrike, metadata });
  };

  useEffect(() => {
    if (!active) return;

    const suppressExitUntilRef = { value: 0 };
    const isSuppressed = () =>
      Date.now() < suppressExitUntilRef.value ||
      Boolean(
        (window as unknown as { __codesochScreenPickerOpen?: boolean })
          .__codesochScreenPickerOpen
      );

    // 1. Visibility change (Tab switch)
    const onVisibility = () => {
      if (document.hidden) {
        if (isSuppressed()) return;
        blurStartRef.current = Date.now();
        report(
          "TAB_SWITCH",
          "HIGH",
          "Unauthorized tab switch detected! Return immediately.",
          true
        );
      } else if (blurStartRef.current) {
        const awaySec = Number(((Date.now() - blurStartRef.current) / 1000).toFixed(1));
        blurStartRef.current = null;
        if (awaySec > 1) {
          setToast(`Returned after ${awaySec}s away — event logged for faculty review.`);
        }
      }
    };

    // 2. Window blur (Alt+Tab / clicking outside / second app)
    const onBlur = () => {
      if (isSuppressed()) return;
      report(
        "WINDOW_BLUR",
        "HIGH",
        "Window focus lost (possible app/window shift).",
        true
      );
    };

    // 3. Fullscreen lock check
    const onFullscreen = () => {
      if (requireFullscreen && !document.fullscreenElement) {
        if (isSuppressed()) return;
        setFullscreenLost(true);
        report(
          "FULLSCREEN_EXIT",
          "HIGH",
          "Exited locked fullscreen exam mode.",
          true
        );
      } else {
        setFullscreenLost(false);
      }
    };

    // 4. Context menu block
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      report(
        "CONTEXT_MENU_BLOCKED",
        "LOW",
        "Right-click context menu is disabled during exams.",
        false,
        undefined,
        5000
      );
    };

    // 5. DevTools, synthetic script & unauthorized shortcut block
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.isTrusted) {
        e.preventDefault();
        e.stopPropagation();
        report(
          "SYNTHETIC_INPUT_DETECTED",
          "CRITICAL",
          "Blocked synthetic/scripted keypress event (auto-answer script suspected).",
          true,
          { key: e.key, flaggedForHumanReview: true },
          5000
        );
        return;
      }

      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      const blockedDevTools =
        key === "f12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrlOrMeta && ["u", "s", "p"].includes(key));

      if (blockedDevTools) {
        e.preventDefault();
        e.stopPropagation();
        report(
          "SHORTCUT_BLOCKED",
          "MEDIUM",
          `Blocked restricted shortcut (${e.key.toUpperCase()}).`,
          true,
          { key: e.key, ctrl: e.ctrlKey, shift: e.shiftKey }
        );
      }

      if (key === "printscreen") {
        e.preventDefault();
        // Suppress cascading false FULLSCREEN_EXIT / WINDOW_BLUR from same screenshot action
        suppressExitUntilRef.value = Date.now() + 3000;
        report(
          "SCREEN_SHARE_ATTEMPT",
          "HIGH",
          "Screen capture shortcut (PrintScreen) detected and logged.",
          true
        );
      }

      if (blockCopyPaste && ctrlOrMeta && ["c", "v", "x"].includes(key)) {
        // Textarea handler also intercepts, this catches global attempts
        const target = e.target as HTMLElement | null;
        if (target?.tagName === "TEXTAREA" || target?.tagName === "INPUT") {
          e.preventDefault();
          report(
            "COPY_PASTE_ATTEMPT",
            "MEDIUM",
            `Blocked clipboard shortcut (Ctrl+${key.toUpperCase()}).`,
            true
          );
        }
      }
    };

    // 6. Periodic DevTools, extension, and multi-monitor scan
    const interval = window.setInterval(() => {
      if (detectDevToolsHeuristic()) {
        report(
          "DEVTOOLS_OPENED",
          "CRITICAL",
          "Developer Tools viewport anomaly detected!",
          true,
          {
            widthDelta: window.outerWidth - window.innerWidth,
            heightDelta: window.outerHeight - window.innerHeight,
          },
          15000
        );
      }
      if (detectExtensions) {
        const ext = detectInjectedExtensions();
        if (ext.length > 0) {
          report(
            "EXTENSION_DETECTED",
            "HIGH",
            `Unauthorized browser extension activity suspected (${ext[0]}).`,
            false,
            { findings: ext },
            25000
          );
        }
      }
      if (requireSingleMonitor && detectMultiMonitor()) {
        report(
          "MULTI_MONITOR_DETECTED",
          "HIGH",
          "Multiple displays detected. Disconnect secondary monitor.",
          false,
          undefined,
          30000
        );
      }
    }, 5000);

    // 7. Intercept unauthorized getDisplayMedia calls (allow only official proctor share)
    let origGetDisplayMedia: MediaDevices["getDisplayMedia"] | undefined;
    if (detectScreenShare && navigator.mediaDevices?.getDisplayMedia) {
      origGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(
        navigator.mediaDevices
      );
      navigator.mediaDevices.getDisplayMedia = async (constraints) => {
        if ((window as unknown as { __codesochAllowScreenShare?: boolean }).__codesochAllowScreenShare) {
          return origGetDisplayMedia!(constraints);
        }
        report(
          "SCREEN_SHARE_ATTEMPT",
          "CRITICAL",
          "Unauthorized screen sharing API call blocked during proctored exam!",
          true
        );
        throw new DOMException(
          "Screen sharing is prohibited during CodeSoch proctored exams.",
          "NotAllowedError"
        );
      };
    }

    // 8. DOM MutationObserver for newly injected extension elements
    let observer: MutationObserver | null = null;
    if (detectExtensions && document.body) {
      observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node instanceof HTMLElement) {
              const id = (node.id || "").toLowerCase();
              const cls = (typeof node.className === "string" ? node.className : "").toLowerCase();
              if (
                id.includes("grammarly") ||
                id.includes("chatgpt") ||
                id.includes("monica") ||
                cls.includes("extension")
              ) {
                report(
                  "EXTENSION_DETECTED",
                  "HIGH",
                  `Detected dynamic extension DOM injection (${node.tagName}).`,
                  false,
                  { id: node.id },
                  20000
                );
              }
            }
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: false });
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown, true);
      window.clearInterval(interval);
      observer?.disconnect();
      if (origGetDisplayMedia && navigator.mediaDevices) {
        navigator.mediaDevices.getDisplayMedia = origGetDisplayMedia;
      }
    };
  }, [
    active,
    requireFullscreen,
    blockCopyPaste,
    detectExtensions,
    detectScreenShare,
    requireSingleMonitor,
  ]);

  if (!active) return null;

  return (
    <>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex max-w-md items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/95 px-4 py-3 text-sm text-red-100 shadow-2xl backdrop-blur">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <div className="font-semibold text-red-200">Proctor Warning</div>
            <div className="text-xs text-red-200/90">{toast}</div>
          </div>
        </div>
      )}

      {fullscreenLost && requireFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/95 p-6 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-surface-900 p-8 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-white">
              Fullscreen Lock Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              This violation has been recorded and sent to your faculty proctor.
              Return to fullscreen immediately to resume your exam.
            </p>
            <button
              onClick={async () => {
                const ok = await requestExamFullscreen();
                if (ok) setFullscreenLost(false);
              }}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-500"
            >
              <Maximize2 className="h-4 w-4" />
              Re-enter Locked Fullscreen
            </button>
          </div>
        </div>
      )}
    </>
  );
}
