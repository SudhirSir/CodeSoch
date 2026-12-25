"use client";

import { useState } from "react";
import { Lock, MessageSquareText, Send, X } from "lucide-react";

interface ChatMsg {
  role: "user" | "guru";
  text: string;
  topic?: string;
}

const STARTER_PROMPTS = [
  "Explain Two Sum with Hash Map",
  "What are Coffman's deadlock conditions?",
  "TCP vs UDP for interviews",
  "How to answer Tell me about yourself?",
];

export function STGuruChat({ compact = false }: { compact?: boolean }) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "guru",
      topic: "ST Guru Ji · SUDHIR TUTORIALS",
      text: "Namaste! I'm **ST Guru Ji**, your study mentor at SUDHIR TUTORIALS. Ask me any doubt in DSA, Coding, OS, Networks, System Design, Aptitude, or Interview Prep.\n\n*Note: I am automatically disabled during tests and proctored exams.*",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lockedMsg, setLockedMsg] = useState<string | null>(null);

  const sendQuestion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    setLockedMsg(null);

    try {
      const res = await fetch("/api/guru", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      if (res.status === 403 && data.locked) {
        setLockedMsg(data.error);
        setMessages((prev) => [
          ...prev,
          { role: "guru", topic: "Exam Lock Active", text: data.error },
        ]);
      } else if (res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "guru", topic: data.topic, text: data.reply },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "guru",
            text: data.error || "Unable to answer right now. Try again.",
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white ${
        compact ? "h-[460px] shadow-2xl" : "h-[600px]"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <MessageSquareText className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-950">ST Guru Ji</div>
            <div className="text-[11px] text-slate-500">
              SUDHIR TUTORIALS · Doubt Solver
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
          <Lock className="h-3 w-3 text-slate-400" />
          Off in exams
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto bg-[#f8fafc] p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700"
              }`}
            >
              {m.topic && (
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                  {m.topic}
                </div>
              )}
              <div className="whitespace-pre-line">{m.text}</div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-400">ST Guru Ji is thinking...</div>
        )}
      </div>

      {/* Quick prompts */}
      {!lockedMsg && messages.length <= 2 && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3 py-2">
          {STARTER_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendQuestion(p)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-700"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={Boolean(lockedMsg) || loading}
          placeholder={
            lockedMsg
              ? "Disabled during active exam..."
              : "Ask ST Guru Ji a doubt..."
          }
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 disabled:bg-slate-100"
        />
        <button
          type="submit"
          disabled={Boolean(lockedMsg) || loading || !input.trim()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-40"
          aria-label="Send question"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

/**
 * Floating widget shown on Student study/practice pages only.
 * Explicitly hides itself on exam routes (/student/exams/*) and quiz sessions.
 */
export function STGuruFloatingButton() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[340px] sm:w-[380px]">
          <div className="mb-2 flex justify-end">
            <button
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" /> Close
            </button>
          </div>
          <STGuruChat compact />
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-800"
        >
          <MessageSquareText className="h-4 w-4 text-blue-400" />
          Ask ST Guru Ji
        </button>
      )}
    </div>
  );
}
