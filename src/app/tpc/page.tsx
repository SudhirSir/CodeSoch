import { redirect } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Users,
} from "lucide-react";
import { getSession, hasRole } from "@/lib/auth";
import { buildStudentAIReport } from "@/lib/ai-coach";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";

export default async function TpcDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=FACULTY");
  if (!hasRole(session, ["FACULTY", "COLLEGE_ADMIN", "SUPER_ADMIN"])) {
    redirect("/student/analytics");
  }

  const db = getDb();
  const students = db.users.filter(
    (u) =>
      u.role === "STUDENT" &&
      (session.role === "SUPER_ADMIN" || u.collegeId === session.collegeId)
  );

  const reports = students.map((st) => ({
    studentId: st.id,
    name: st.name,
    rollNumber: st.rollNumber ?? "—",
    department: st.department ?? "—",
    ...buildStudentAIReport({
      userId: st.id,
      submissions: db.submissions,
      practiceAttempts: db.practiceAttempts,
      interviewSessions: db.interviewSessions,
    }),
  }));

  const avgReadiness =
    reports.length === 0
      ? 0
      : Math.round(
          reports.reduce((s, r) => s + r.readinessScore, 0) / reports.length
        );
  const readyCount = reports.filter((r) => r.readinessScore >= 70).length;
  const needsHelpCount = reports.filter((r) => r.readinessScore < 50).length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-blue-600">
            Training &amp; Placement Cell (TPC) Command Center
          </div>
          <h1 className="mt-1 text-3xl font-bold text-slate-950">
            Batch Placement Readiness &amp; AI Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track every student&apos;s Coding, Aptitude, Verbal, OS, Networks,
            System Design, and AI Mock Interview readiness in one view.
          </p>
        </div>

        {/* Summary KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Enrolled Students</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-950">
              {reports.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Batch Avg Readiness</span>
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-950">
              {avgReadiness}%
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Shortlist-Ready (≥70%)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-emerald-700">
              {readyCount}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Needs TPC Coaching (&lt;50%)</span>
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-2 text-3xl font-bold text-amber-700">
              {needsHelpCount}
            </div>
          </div>
        </div>

        {/* Student-wise Matrix */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-950">
              Student-Wise AI Placement Readiness Matrix
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-3 pr-3 font-medium">Student</th>
                  <th className="pb-3 pr-3 font-medium">Readiness</th>
                  <th className="pb-3 pr-3 font-medium">Coding</th>
                  <th className="pb-3 pr-3 font-medium">Aptitude</th>
                  <th className="pb-3 pr-3 font-medium">Verbal</th>
                  <th className="pb-3 pr-3 font-medium">OS / Net / SD</th>
                  <th className="pb-3 pr-3 font-medium">AI Interview</th>
                  <th className="pb-3 font-medium">AI Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => {
                  const getScore = (cat: string) =>
                    r.categoryScores.find((c) => c.category === cat)?.score ?? 0;
                  return (
                    <tr key={r.studentId}>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold text-slate-950">{r.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {r.rollNumber} · {r.department}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            r.readinessScore >= 70
                              ? "bg-emerald-50 text-emerald-700"
                              : r.readinessScore >= 45
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {r.readinessScore}%
                        </span>
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-slate-800">
                        {getScore("CODING")}%
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-slate-800">
                        {getScore("APTITUDE")}%
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-slate-800">
                        {getScore("ENGLISH_VERBAL")}%
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-slate-700">
                        {getScore("OS")}/{getScore("NETWORKS")}/
                        {getScore("SYSTEM_DESIGN")}%
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-blue-700">
                        {r.interviewAvg}%
                      </td>
                      <td className="max-w-xs py-3.5 text-slate-500">
                        {r.actionPlan[0]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
