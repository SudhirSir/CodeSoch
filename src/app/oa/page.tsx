import Link from "next/link";
import { redirect } from "next/navigation";
import { FileCheck2 } from "lucide-react";
import { getSession, hasModule, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { OaConsoleClient } from "@/components/OaConsoleClient";

export default async function CorporateOaPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=FACULTY");
  if (!hasRole(session, ["FACULTY", "COLLEGE_ADMIN", "SUPER_ADMIN"])) {
    redirect("/student");
  }

  const enabledModules = session.enabledModules ?? [];
  const hasOa = hasModule(session, "CORPORATE_OA");

  const db = getDb();
  const exams =
    session.role === "SUPER_ADMIN"
      ? db.exams
      : db.exams.filter((e) => e.collegeId === session.collegeId);
  const invites = (db.oaInvites ?? []).filter(
    (inv) =>
      session.role === "SUPER_ADMIN" || inv.collegeId === session.collegeId
  );
  const problems = db.problems.map((p) => ({
    id: p.id,
    title: p.title,
    difficulty: p.difficulty,
    category: p.category,
  }));

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={enabledModules}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!hasOa ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <FileCheck2 className="mx-auto h-10 w-10 text-slate-400" />
            <h1 className="mt-4 text-xl font-bold text-slate-950">
              Corporate OA module not enabled
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your tenant does not currently have the{" "}
              <strong>Corporate Hiring OA</strong> module enabled.
            </p>
            <Link
              href="/contact?topic=Corporate%20Hiring%20Assessments"
              className="mt-5 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Contact SUDHIR TUTORIALS
            </Link>
          </div>
        ) : (
          <OaConsoleClient
            companyName={session.collegeName}
            collegeId={session.collegeId}
            initialExams={exams}
            initialProblems={problems}
            initialInvites={invites}
          />
        )}
      </main>
    </div>
  );
}
