import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  Shield,
} from "lucide-react";
import { getSession, hasModule } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { STGuruFloatingButton } from "@/components/STGuruWidget";

export default async function StudentAcademicPortalPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");
  if (!hasModule(session, "ACADEMIC")) {
    redirect("/student/tpc");
  }

  const db = getDb();
  const collegeExams = db.exams.filter(
    (e) => session.role === "SUPER_ADMIN" || e.collegeId === session.collegeId
  );
  const mySubmissions = db.submissions.filter(
    (s) => s.userId === session.userId
  );
  const solvedCount = new Set(
    mySubmissions
      .filter((s) => s.status === "ACCEPTED")
      .map((s) => s.problemId)
  ).size;
  const completedLessons = db.completedLessons[session.userId]?.length ?? 0;
  const totalLessons = db.courses.reduce((acc, c) => acc + c.lessons.length, 0);
  const hasActiveExam = db.attempts.some(
    (a) =>
      a.userId === session.userId &&
      (a.status === "IN_PROGRESS" || a.status === "FLAGGED")
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
        activePortal="ACADEMIC"
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{session.collegeName}</span>
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                Academic Coding Portal
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.025em] text-slate-950">
              Welcome back, {session.name.split(" ")[0]}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/student/compiler"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Open Compiler
            </Link>
            <Link
              href="/student/practice"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <Code2 className="h-4 w-4" />
              Open Coding IDE
            </Link>
          </div>
        </div>

        {/* Academic Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              Problems Solved
            </div>
            <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
              {solvedCount} / {db.problems.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              Lessons Completed
            </div>
            <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
              {completedLessons} / {totalLessons}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              Active Academic Exams
            </div>
            <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
              {collegeExams.length}
            </div>
          </div>
        </div>

        {/* Featured C++ OOP 6-Unit Course */}
        <Link
          href="/student/cpp"
          className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-white p-6 transition hover:border-blue-400 sm:flex-row sm:items-center"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Featured Academic Course · Sequential Units
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-950">
              Object-Oriented Programming with C++ (Units I – VI)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Complete syllabus with chapters, detailed notes, 30 coding
              exercises (5 per unit), and 60 MCQs (10 per unit).
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white">
            Open C++ Course
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {/* Academic Exams */}
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-950">
              Proctored Practical Exams
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Shield className="h-3.5 w-3.5 text-emerald-600" />
              Anti-cheat guard active · Zero AI
            </span>
          </div>

          {collegeExams.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              No academic exams scheduled right now.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {collegeExams.map((exam) => {
                const attempt = db.attempts.find(
                  (a) => a.examId === exam.id && a.userId === session.userId
                );
                return (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {exam.courseCode}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {exam.status}
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-950">
                        {exam.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {exam.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {exam.durationMin} mins
                        </span>
                        <span>{exam.problemIds.length} problems</span>
                        <span>Max {exam.maxStrikes} strikes</span>
                      </div>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-xs text-slate-500">
                        {attempt
                          ? `Status: ${attempt.status.replace("_", " ")}`
                          : "Not started"}
                      </span>
                      <Link
                        href={`/student/exams/${exam.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        {attempt?.status === "SUBMITTED" ||
                        attempt?.status === "AUTO_SUBMITTED"
                          ? "View Summary"
                          : "Enter Exam"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Courses & Practice */}
        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950">
                Learning Tracks
              </h2>
              <Link
                href="/student/learn"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="space-y-2.5">
              {db.courses.map((course) => (
                <Link
                  key={course.id}
                  href="/student/learn"
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 text-slate-400" />
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {course.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {course.lessons.length} lessons · {course.durationHrs} hrs
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">
                    {course.level}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-950">
                Practice Problems
              </h2>
              <Link
                href="/student/practice"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Open IDE
              </Link>
            </div>
            <div className="space-y-2.5">
              {db.problems.map((p) => (
                <Link
                  key={p.id}
                  href={`/student/practice?problem=${p.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition hover:bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {p.title}
                    </div>
                    <div className="text-xs text-slate-500">{p.category}</div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      p.difficulty === "EASY"
                        ? "bg-emerald-50 text-emerald-700"
                        : p.difficulty === "MEDIUM"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {p.difficulty}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      {!hasActiveExam && <STGuruFloatingButton />}
    </div>
  );
}
