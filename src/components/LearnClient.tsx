"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, Circle, Clock } from "lucide-react";
import type { Course } from "@/lib/types";

interface LearnClientProps {
  courses: Course[];
  initialCompleted: string[];
}

export function LearnClient({ courses, initialCompleted }: LearnClientProps) {
  const [selectedLessonId, setSelectedLessonId] = useState(
    courses[0]?.lessons[0]?.id ?? ""
  );
  const [completed, setCompleted] = useState<string[]>(initialCompleted);
  const [saving, setSaving] = useState(false);

  const allLessons = courses.flatMap((c) =>
    c.lessons.map((l) => ({ ...l, courseTitle: c.title }))
  );
  const current = allLessons.find((l) => l.id === selectedLessonId) ?? allLessons[0];
  const isDone = current ? completed.includes(current.id) : false;

  const toggleComplete = async () => {
    if (!current) return;
    setSaving(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: current.id }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.completedLessonIds)) {
        setCompleted(data.completedLessonIds);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Sidebar */}
      <aside className="space-y-5 lg:col-span-4">
        {courses.map((course) => (
          <div
            key={course.id}
            className="rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-950">{course.title}</h2>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                {course.level}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{course.description}</p>
            <div className="mt-3 space-y-1.5">
              {course.lessons.map((lesson) => {
                const done = completed.includes(lesson.id);
                const active = lesson.id === current?.id;
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                      active
                        ? "bg-blue-50 font-semibold text-blue-800 ring-1 ring-brand-500/40"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </aside>

      {/* Content */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8">
        {current ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-blue-600">
                  <BookOpen className="h-3.5 w-3.5" />
                  {current.courseTitle}
                </div>
                <h1 className="mt-1 text-2xl font-bold text-slate-950">
                  {current.title}
                </h1>
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  {current.durationMin} min read
                </div>
              </div>
              <button
                onClick={toggleComplete}
                disabled={saving}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  isDone
                    ? "border border-emerald-500/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-500/25"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isDone ? "Completed" : "Mark Complete"}
              </button>
            </div>

            <div className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-700">
              {current.contentMd}
            </div>

            <div className="mt-8">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Reference Code Example
              </div>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-[#0d1117] p-4 font-mono text-xs leading-6 text-slate-100">
                <code>{current.starterCode}</code>
              </pre>
            </div>
          </>
        ) : (
          <div className="text-sm text-slate-500">Select a lesson to start.</div>
        )}
      </section>
    </div>
  );
}
