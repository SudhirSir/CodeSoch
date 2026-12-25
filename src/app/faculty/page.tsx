import { redirect } from "next/navigation";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { FacultyClient } from "@/components/FacultyClient";

export default async function FacultyPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=FACULTY");
  if (!hasRole(session, ["FACULTY", "COLLEGE_ADMIN", "SUPER_ADMIN"])) {
    redirect("/student");
  }

  const db = getDb();
  const exams =
    session.role === "SUPER_ADMIN"
      ? db.exams
      : db.exams.filter((e) => e.collegeId === session.collegeId);
  const examIds = new Set(exams.map((e) => e.id));
  const attempts = db.attempts.filter((a) => examIds.has(a.examId));
  const violations = db.violations.filter((v) => examIds.has(v.examId));

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <FacultyClient
          initialExams={exams}
          initialAttempts={attempts}
          initialViolations={violations}
          problems={db.problems}
        />
      </main>
    </div>
  );
}
