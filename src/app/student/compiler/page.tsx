import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { PortalNav } from "@/components/PortalNav";
import { CompilerClient } from "@/components/CompilerClient";
import { STGuruFloatingButton } from "@/components/STGuruWidget";
import { getDb } from "@/lib/store";

export default async function StudentCompilerPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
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
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Academic Coding Playground
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Online Coding Compiler
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Write and run custom programs with stdin input and live console
            output for daily coding practice.
          </p>
        </div>
        <CompilerClient />
      </main>
      {!hasActiveExam && <STGuruFloatingButton />}
    </div>
  );
}
