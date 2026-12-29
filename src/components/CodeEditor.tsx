"use client";

import { useMemo, useRef } from "react";
import type { Language } from "@/lib/types";

interface CodeEditorProps {
  value: string;
  onChange: (val: string) => void;
  language: Language;
  blockClipboard?: boolean;
  onBlockedClipboard?: (action: "copy" | "cut" | "paste") => void;
  antiScriptGuard?: boolean;
  onScriptAnomaly?: (payload: {
    kind: "SYNTHETIC" | "BULK_INJECT" | "KEY_MISMATCH" | "BOT_CADENCE";
    message: string;
    metadata?: Record<string, unknown>;
  }) => void;
  heightClass?: string;
  readOnly?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language,
  blockClipboard = false,
  onBlockedClipboard,
  antiScriptGuard = false,
  onScriptAnomaly,
  heightClass = "h-[360px]",
  readOnly = false,
}: CodeEditorProps) {
  const lastKeyRef = useRef<{ key: string; ts: number } | null>(null);
  const keyTimesRef = useRef<number[]>([]);
  const mismatchStreakRef = useRef<number>(0);
  const lastAnomalyTsRef = useRef<Record<string, number>>({});

  const emitAnomaly = (
    kind: "SYNTHETIC" | "BULK_INJECT" | "KEY_MISMATCH" | "BOT_CADENCE",
    message: string,
    metadata?: Record<string, unknown>
  ) => {
    const now = Date.now();
    if (now - (lastAnomalyTsRef.current[kind] ?? 0) < 6000) return;
    lastAnomalyTsRef.current[kind] = now;
    onScriptAnomaly?.({ kind, message, metadata });
  };

  const lines = useMemo(() => {
    const count = Math.max(12, value.split("\n").length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (antiScriptGuard && !e.nativeEvent.isTrusted) {
      e.preventDefault();
      e.stopPropagation();
      emitAnomaly(
        "SYNTHETIC",
        "Blocked synthetic/scripted keyboard event (auto-typer suspected).",
        { key: e.key, isTrusted: false }
      );
      return;
    }

    if (antiScriptGuard && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      lastKeyRef.current = { key: e.key, ts: now };
      keyTimesRef.current.push(now);
      // Keep last 16 keystrokes
      if (keyTimesRef.current.length > 16) keyTimesRef.current.shift();

      // Detect robotic auto-typer cadence (nearly identical inter-key interval)
      if (keyTimesRef.current.length >= 14) {
        const intervals: number[] = [];
        for (let i = 1; i < keyTimesRef.current.length; i++) {
          intervals.push(keyTimesRef.current[i] - keyTimesRef.current[i - 1]);
        }
        const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const variance =
          intervals.reduce((a, b) => a + Math.pow(b - avg, 2), 0) /
          intervals.length;
        const stdDev = Math.sqrt(variance);
        const charsPerSec = avg > 0 ? 1000 / avg : 999;

        if (charsPerSec > 20 || (avg < 120 && stdDev < 3.5)) {
          emitAnomaly(
            "BOT_CADENCE",
            `Abnormal automated typing speed/cadence detected (${Math.round(charsPerSec)} chars/sec). Flagged for human review.`,
            {
              charsPerSec: Math.round(charsPerSec),
              avgIntervalMs: Math.round(avg),
              stdDevMs: Number(stdDev.toFixed(2)),
            }
          );
          keyTimesRef.current = [];
        }
      }
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = value.slice(0, start) + "  " + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;

    if (antiScriptGuard) {
      const native = e.nativeEvent as InputEvent;

      // 1. Block untrusted programmatic input events
      if (!native.isTrusted) {
        emitAnomaly(
          "SYNTHETIC",
          "Blocked untrusted programmatic input injection into exam editor.",
          { inputType: native.inputType }
        );
        return;
      }

      const delta = next.length - value.length;

      // 2. Block bulk text injection (> 4 chars in one keystroke/event without allowed paste)
      if (delta > 4) {
        emitAnomaly(
          "BULK_INJECT",
          `Blocked bulk text injection (+${delta} characters at once — possible auto-answer script).`,
          { delta, inputType: native.inputType }
        );
        return;
      }

      // 3. Detect "press any key -> writes correct answer" script mismatch
      if (
        delta === 1 &&
        native.inputType === "insertText" &&
        typeof native.data === "string" &&
        native.data.length === 1 &&
        lastKeyRef.current &&
        Date.now() - lastKeyRef.current.ts < 350
      ) {
        const expectedKey = lastKeyRef.current.key;
        const insertedChar = native.data;
        if (
          expectedKey.length === 1 &&
          expectedKey !== insertedChar &&
          expectedKey.toLowerCase() !== insertedChar.toLowerCase()
        ) {
          mismatchStreakRef.current += 1;
          if (mismatchStreakRef.current >= 4) {
            mismatchStreakRef.current = 0;
            emitAnomaly(
              "KEY_MISMATCH",
              "Repeated key-to-character mismatch detected (any-key auto-answer script suspected). Flagged for human review.",
              { pressedKey: expectedKey, insertedChar }
            );
            return;
          }
        } else {
          mismatchStreakRef.current = 0;
        }
      }
    }

    onChange(next);
  };

  return (
    <div
      className={`relative flex overflow-hidden rounded-xl border border-surface-700 bg-[#0b0e14] font-mono text-sm ${heightClass}`}
    >
      {/* Line numbers */}
      <div className="select-none border-r border-surface-800 bg-surface-900/60 px-3 py-4 text-right text-xs leading-6 text-slate-600">
        {lines.map((n) => (
          <div key={n}>{n}</div>
        ))}
      </div>

      {/* Textarea editor */}
      <textarea
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onDrop={(e) => {
          if (blockClipboard || antiScriptGuard) {
            e.preventDefault();
            onBlockedClipboard?.("paste");
          }
        }}
        readOnly={readOnly}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label={`${language} code editor`}
        onCopy={(e) => {
          if (blockClipboard) {
            e.preventDefault();
            onBlockedClipboard?.("copy");
          }
        }}
        onCut={(e) => {
          if (blockClipboard) {
            e.preventDefault();
            onBlockedClipboard?.("cut");
          }
        }}
        onPaste={(e) => {
          if (blockClipboard) {
            e.preventDefault();
            onBlockedClipboard?.("paste");
          }
        }}
        className="h-full w-full resize-none bg-transparent p-4 text-sm leading-6 text-indigo-100 outline-none placeholder:text-slate-600"
      />
    </div>
  );
}
