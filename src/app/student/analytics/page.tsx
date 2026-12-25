import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Mic,
  Sparkles,
  Target,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { buildStudentAIReport } from "@/lib/ai-coach";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";

export default async function StudentAnalyticsPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const report = buildStudentAIReport({
    userId: session.userId,
    submissions: db.submissions,
    practiceAttempts: db.practiceAttempts,
    interviewSessions: db.interviewSessions,
  });

  const statusColors: Record<string, string> = {
    STRONG: "bg-emerald-500",
    AVERAGE: "bg-amber-400",
    NEEDS_WORK: "bg-red-500",
    NOT_STARTED: "bg-slate-700",
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              AI Placement Coach · Personalized Analytics
            </div>
            <h1 className="mt-1 text-3xl font-bold text-slate-950">
              Your Placement Readiness Report
            </h1>
          </div>
          <div className="flex gap-2.5">
            <Link
              href="/student/prep"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              Take Practice Test
            </Link>
            <Link
              href="/student/interview"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Mic className="h-3.5 w-3.5" />
              Practice AI Interview
            </Link>
          </div>
        </div>

        {/* AI Summary Hero */}
        <section className="grid gap-6 rounded-2xl border border-brand-500/30 bg-gradient-to-br from-blue-50 via-white to-white p-7 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Overall AI Readiness Score
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-5xl font-extrabold text-slate-950">
                {report.readinessScore}%
              </span>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                {report.band}
              </span>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-400"
                style={{ width: `${report.readinessScore}%` }}
              />
            </div>
            <div className="mt-3 text-xs text-slate-500">
              AI Mock Interview Average:{" "}
              <strong className="text-slate-950">{report.interviewAvg}%</strong>
            </div>
          </div>

          <div className="flex flex-col justify-center border-t border-slate-200 pt-5 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
              <Sparkles className="h-4 w-4" /> AI Mentor Diagnosis
            </div>
            <p className="mt-2 text-base leading-relaxed text-slate-800">
              {report.aiSummary}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/70 p-3.5 text-xs">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Strong Areas
                </div>
                <div className="text-slate-700">
                  {report.strongAreas.length > 0
                    ? report.strongAreas.join(", ")
                    : "Complete more tests to reveal strengths."}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-50/70 p-3.5 text-xs">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Needs Improvement
                </div>
                <div className="text-slate-700">
                  {report.weakAreas.length > 0
                    ? report.weakAreas.join(", ")
                    : "No weak areas flagged yet — keep testing!"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subject Breakdown & Personalized Action Plan */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="mb-5 text-lg font-bold text-slate-950">
              Skill-by-Skill Performance Matrix
            </h2>
            <div className="space-y-4">
              {report.categoryScores.map((c) => (
                <div key={c.category}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-950">{c.label}</span>
                    <span className="text-slate-500">
                      {c.attempts === 0
                        ? "Not attempted yet"
                        : `${c.score}% (${c.attempts} attempt${c.attempts === 1 ? "" : "s"})`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${statusColors[c.status]}`}
                      style={{ width: `${c.attempts === 0 ? 4 : c.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-950">
              <Target className="h-5 w-5 text-blue-600" />
              AI Action Plan — What To Do Next
            </div>
            <ol className="space-y-3">
              {report.actionPlan.map((step, i) => (
                <li
                  key={i}
                  className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <Link
              href="/student/prep"
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Execute Next Practice Sprint
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
