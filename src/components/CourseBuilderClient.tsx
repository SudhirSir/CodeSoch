"use client";

import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import type { College, Course } from "@/lib/types";

export function CourseBuilderClient({
  initialCourses,
  colleges,
  isSuper,
}: {
  initialCourses: Course[];
  colleges: College[];
  isSuper: boolean;
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [durationHrs, setDurationHrs] = useState(20);
  const [assignedIds, setAssignedIds] = useState<string[]>(
    colleges[0] ? [colleges[0].id] : []
  );
  const [lessonTitle, setLessonTitle] = useState("Week 1: Core Concepts & Study Notes");
  const [lessonContent, setLessonContent] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_COURSE",
        title,
        description,
        level,
        durationHrs,
        assignedCollegeIds: assignedIds,
        lessonTitle,
        lessonContent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(`Error: ${data.error}`);
      return;
    }
    setCourses((prev) => [data.course, ...prev]);
    setTitle("");
    setDescription("");
    setLessonContent("");
    setStatus("Course created & assigned! Students in selected colleges can now view it in /student/learn.");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
      >
        <div className="flex items-center gap-2 text-base font-bold text-slate-950">
          <Plus className="h-4 w-4 text-blue-600" />
          Create &amp; Assign New Course
        </div>
        <input
          required
          placeholder="Course Title (e.g. Placement DSA Bootcamp)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-600"
        />
        <textarea
          required
          rows={2}
          placeholder="Course description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-600"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={level}
            onChange={(e) =>
              setLevel(e.target.value as "Beginner" | "Intermediate" | "Advanced")
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
          <input
            type="number"
            min={1}
            max={200}
            value={durationHrs}
            onChange={(e) => setDurationHrs(Number(e.target.value))}
            placeholder="Hours"
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
          />
        </div>

        {isSuper && (
          <div>
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              Assign to Colleges / TPCs
            </div>
            <div className="flex flex-wrap gap-1.5">
              {colleges.map((c) => {
                const picked = assignedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setAssignedIds((prev) =>
                        picked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                      )
                    }
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                      picked
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {c.slug}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 pt-3">
          <div className="mb-2 text-xs font-semibold text-slate-700">
            First Study Material Lesson
          </div>
          <input
            required
            placeholder="Lesson Title"
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
          />
          <textarea
            required
            rows={4}
            placeholder="Study material / notes for students..."
            value={lessonContent}
            onChange={(e) => setLessonContent(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
          />
        </div>

        {status && (
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            {status}
          </div>
        )}
        <button
          type="submit"
          className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Publish &amp; Assign Course
        </button>
      </form>

      <div className="space-y-4 lg:col-span-7">
        <h2 className="text-base font-bold text-slate-950">
          Existing Courses &amp; Assignments ({courses.length})
        </h2>
        {courses.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-950">{c.title}</h3>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {c.level} · {c.durationHrs} hrs
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">{c.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>{c.lessons.length} lesson(s)</span>
              <span>·</span>
              <span>
                Assigned to:{" "}
                <strong className="text-slate-800">
                  {c.assignedCollegeIds && c.assignedCollegeIds.length > 0
                    ? c.assignedCollegeIds
                        .map(
                          (id) =>
                            colleges.find((col) => col.id === id)?.slug ?? id
                        )
                        .join(", ")
                    : "All Colleges (Global)"}
                </strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
