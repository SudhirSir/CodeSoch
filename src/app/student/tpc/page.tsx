import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Code2,
  Mic,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { getSession, hasModule } from "@/lib/auth";
import { buildStudentAIReport } from "@/lib/ai-coach";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";

export default async function StudentTpcPortalPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");
  if (!hasModule(session, "TPC")) {
    redirect("/student/academic");
  }

  const db = getDb();
  const report = buildStudentAIReport({
    userId: session.userId,
    submissions: db.submissions,
    practiceAttempts: db.practiceAttempts,
    interviewSessions: db.interviewSessions,
  });
  const myTests = db.practiceAttempts.filter(
    (a) => a.userId === session.userId
  );
  const myInterviews = db.interviewSessions.filter(
    (i) => i.userId === session.userId
  );
  const solvedIds = new Set(
    db.submissions
      .filter((s) => s.userId === session.userId && s.status === "ACCEPTED")
      .map((s) => s.problemId)
  );
  const sdeProblems = db.problems;
  const tpcExams =
    session.role === "SUPER_ADMIN"
      ? db.exams
      : db.exams.filter((e) => e.collegeId === session.collegeId);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
        activePortal="TPC"
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{session.collegeName}</span>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700">
                TPC Placement Portal
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.025em] text-slate-950">
              Placement Prep — {session.name.split(" ")[0]}
            </h1>
          </div>
          <Link
            href="/student/interview"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Mic className="h-4 w-4" />
            Start AI Mock Interview
          </Link>
        </div>

        {/* Placement KPIs */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              AI Readiness Score
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-950">
                {report.readinessScore}%
              </span>
              <span className="text-xs font-medium text-blue-600">
                {report.band}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              Placement Tests Taken
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-950">
              {myTests.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-medium text-slate-500">
              AI Mock Interviews
            </div>
            <div className="mt-1.5 text-2xl font-bold text-slate-950">
              {myInterviews.length}
              {myInterviews.length > 0 && (
                <span className="ml-1.5 text-xs font-medium text-emerald-700">
                  avg {report.interviewAvg}%
                </span>
              )}
            </div>
          </div>
        </div>

        {/* TPC Core Tools */}
        <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/student/practice",
              icon: Target,
              title: "SDE Placement Sheet",
              desc: "28 original curated DSA problems across Arrays, Hashing, Two Pointers, Stacks, BS & DP.",
              cta: "Solve problems",
            },
            {
              href: "/student/prep",
              icon: BrainCircuit,
              title: "Placement Practice Tests",
              desc: "Aptitude, English/Verbal, Operating Systems, Computer Networks & System Design.",
              cta: "Browse tests",
            },
            {
              href: "/student/interview",
              icon: Mic,
              title: "AI Mock Interview",
              desc: "SDE-1 Full Stack, Backend Core CS & HR rounds with instant rubric feedback.",
              cta: "Practice interview",
            },
            {
              href: "/student/analytics",
              icon: Sparkles,
              title: "AI Performance Coach",
              desc: "Full subject-by-subject breakdown, weak areas & personalized action plan.",
              cta: "Open AI report",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-950">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {card.desc}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                  {card.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </section>

        {/* Proctored TPC Mock Exams (Exam Arena) */}
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-base font-bold text-slate-950">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Proctored Placement Mocks &amp; Tests (Exam Arena)
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                All TPC placement tests run in fullscreen locked{" "}
                <strong>Exam Mode</strong> right in Chrome with Camera, Mic,
                Entire Screen Share, and AI integrity checks.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {tpcExams.length} Live Exam(s)
            </span>
          </div>

          {tpcExams.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
              No proctored TPC mock exams published for your college yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {tpcExams.map((exam) => {
                const attempt = db.attempts.find(
                  (a) => a.examId === exam.id && a.userId === session.userId
                );
                const done =
                  attempt?.status === "SUBMITTED" ||
                  attempt?.status === "AUTO_SUBMITTED";
                return (
                  <div
                    key={exam.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8fafc] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                          {exam.courseCode}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          {exam.durationMin} mins · 4 Warnings
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-950">
                        {exam.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600">
                        {exam.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                        {(exam.requireCamera ?? true) && (
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
                            Camera
                          </span>
                        )}
                        {(exam.requireMicrophone ?? true) && (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                            Voice
                          </span>
                        )}
                        <span className="rounded bg-slate-200/70 px-2 py-0.5 text-slate-700">
                          Screen Share
                        </span>
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                          AI Proctor
                        </span>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
                          Exam Mode
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                      <span className="text-[11px] font-medium text-slate-500">
                        {attempt
                          ? `${attempt.status.replace("_", " ")} · Risk ${attempt.riskScore}%`
                          : "Not started"}
                      </span>
                      <Link
                        href={`/student/exams/${exam.id}`}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                          done
                            ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                            : "bg-slate-900 text-white hover:bg-blue-600"
                        }`}
                      >
                        {done ? "View Result" : "Start in Exam Arena"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* SDE Sheet Problem List (click any problem to open Fullscreen 50/50 IDE) */}
        <section className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-base font-bold text-slate-950">
                <Code2 className="h-4 w-4 text-blue-600" />
                SDE Placement Sheet — Problem List ({sdeProblems.length})
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Click any problem to launch it directly in fullscreen 50/50 mode
                (Question + Compiler).
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Solved: {solvedIds.size} / {sdeProblems.length}
              </span>
              <Link
                href="/student/practice"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600"
              >
                Open Full Sheet
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-12 px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">Problem</th>
                  <th className="px-4 py-2.5">Topic</th>
                  <th className="px-4 py-2.5">Difficulty</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sdeProblems.map((p, idx) => {
                  const solved = solvedIds.has(p.id);
                  const diffCls =
                    p.difficulty === "EASY"
                      ? "bg-emerald-50 text-emerald-700"
                      : p.difficulty === "MEDIUM"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-red-50 text-red-700";
                  return (
                    <tr key={p.id} className="transition hover:bg-blue-50/40">
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-950">
                        <Link
                          href={`/student/practice?problem=${p.id}`}
                          className="hover:text-blue-600"
                        >
                          {p.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${diffCls}`}
                        >
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {solved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Solved
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">
                            Unsolved
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/student/practice?problem=${p.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          Solve
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Next AI Recommendations */}
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2 text-base font-bold text-slate-950">
            <Target className="h-4 w-4 text-blue-600" />
            Recommended Next Steps from AI Coach
          </div>
          <ol className="space-y-2.5">
            {report.actionPlan.map((step, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-lg border border-slate-200 bg-[#f8fafc] p-3.5 text-xs text-slate-700"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
