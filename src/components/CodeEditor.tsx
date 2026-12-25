"use client";

import { useMemo } from "react";
import type { Language } from "@/lib/types";

interface CodeEditorProps {
  value: string;
  onChange: (val: string) => void;
  language: Language;
  blockClipboard?: boolean;
  onBlockedClipboard?: (action: "copy" | "cut" | "paste") => void;
  heightClass?: string;
  readOnly?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language,
  blockClipboard = false,
  onBlockedClipboard,
  heightClass = "h-[360px]",
  readOnly = false,
}: CodeEditorProps) {
  const lines = useMemo(() => {
    const count = Math.max(12, value.split("\n").length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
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
