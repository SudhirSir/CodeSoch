import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { BrandLogo } from "@/components/BrandLogo";
import { PrintResultsButton } from "@/components/PrintResultsButton";

export default async function AdminResultsPdfPage({
  searchParams,
}: {
  searchParams: Promise<{ examId?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?role=ADMIN");
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    redirect("/student");
  }

  const { examId } = await searchParams;
  const db = getDb();
  let attempts =
    session.role === "SUPER_ADMIN"
      ? db.attempts
      : db.attempts.filter((a) => a.collegeId === session.collegeId);
  if (examId && examId !== "ALL") {
    attempts = attempts.filter((a) => a.examId === examId);
  }

  return (
    <div className="min-h-screen bg-white p-6 text-slate-900 sm:p-10">
      <div className="mx-auto max-w-6xl">
        {/* Action Bar (hidden in PDF print) */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 print:hidden">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Portal
          </Link>
          <div className="flex gap-2">
            <a
              href={`/api/results/export${examId ? `?examId=${examId}` : ""}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download Excel (.csv)
            </a>
            <PrintResultsButton />
          </div>
        </div>

        {/* Printable Report Header */}
        <div className="flex items-start justify-between border-b border-slate-900 pb-5">
          <div>
            <BrandLogo variant="light" />
            <h1 className="mt-4 text-2xl font-bold text-slate-950">
              Official Assessment &amp; Exam Results Report
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Scope: {session.role === "SUPER_ADMIN" ? "All Onboarded Colleges" : session.collegeName} · Generated on{" "}
              {new Date().toLocaleString()}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <div className="font-semibold text-slate-900">SUDHIR TUTORIALS</div>
            <div>+91 99142 87998</div>
            <div>contact@sudhirtutorials.me</div>
          </div>
        </div>

        {/* Results Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-50 text-slate-700">
                <th className="p-2 font-semibold">#</th>
                <th className="p-2 font-semibold">Student Name</th>
                <th className="p-2 font-semibold">Roll No</th>
                <th className="p-2 font-semibold">Father&apos;s Name</th>
                <th className="p-2 font-semibold">Course / Batch</th>
                <th className="p-2 font-semibold">Contact</th>
                <th className="p-2 font-semibold">Exam</th>
                <th className="p-2 font-semibold">Score</th>
                <th className="p-2 font-semibold">Strikes</th>
                <th className="p-2 font-semibold">Risk</th>
                <th className="p-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {attempts.map((a, idx) => {
                const user = db.users.find((u) => u.id === a.userId);
                const exam = db.exams.find((e) => e.id === a.examId);
                const pct =
                  a.maxScore > 0
                    ? Math.round((a.score / a.maxScore) * 100)
                    : 0;
                return (
                  <tr key={a.id}>
                    <td className="p-2 font-mono text-slate-500">{idx + 1}</td>
                    <td className="p-2 font-semibold text-slate-950">
                      {a.studentName}
                    </td>
                    <td className="p-2 font-mono">
                      {user?.rollNumber ?? a.rollNumber ?? "—"}
                    </td>
                    <td className="p-2">{user?.fatherName ?? "—"}</td>
                    <td className="p-2">
                      {user?.course ?? ""} {user?.department ?? ""}
                      {user?.batch ? ` (${user.batch})` : ""}
                    </td>
                    <td className="p-2 font-mono text-[10px]">
                      <div>{user?.phone ?? "—"}</div>
                      <div className="text-slate-500">{user?.email ?? ""}</div>
                    </td>
                    <td className="p-2">
                      <div className="font-medium">{exam?.title ?? "Exam"}</div>
                      <div className="text-[10px] text-slate-500">
                        {exam?.courseCode ?? ""}
                      </div>
                    </td>
                    <td className="p-2 font-mono font-bold">
                      {a.score}/{a.maxScore} ({pct}%)
                    </td>
                    <td className="p-2 font-mono">{a.strikes}</td>
                    <td className="p-2 font-mono">{a.riskScore}/100</td>
                    <td className="p-2 font-semibold">
                      {a.status.replace("_", " ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {attempts.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">
              No exam attempts found for this report.
            </p>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-4 text-[10px] text-slate-500">
          <span>CodeSoch by SUDHIR TUTORIALS — Verified Assessment Record</span>
          <span>Total Records: {attempts.length}</span>
        </div>
      </div>
    </div>
  );
}
