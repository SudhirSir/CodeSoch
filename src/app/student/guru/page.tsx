import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { STGuruChat } from "@/components/STGuruWidget";

export default async function STGuruPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const activeAttempt = db.attempts.find(
    (a) =>
      a.userId === session.userId &&
      (a.status === "IN_PROGRESS" || a.status === "FLAGGED")
  );
  const activeExam = activeAttempt
    ? db.exams.find((e) => e.id === activeAttempt.examId)
    : null;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            SUDHIR TUTORIALS · AI Doubt Solver
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            ST Guru Ji
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Clear doubts on DSA, Coding, Aptitude, OS, Networks, System Design,
            and Placement Interviews — strictly unavailable during tests and
            proctored exams.
          </p>
        </div>

        {activeExam ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-950">
              ST Guru Ji is locked during your active exam
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-700">
              You currently have an active proctored exam:{" "}
              <strong>{activeExam.title}</strong>. To protect academic
              integrity, AI assistance is blocked until you submit the exam.
            </p>
            <Link
              href={`/student/exams/${activeExam.id}`}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Exam Arena
            </Link>
          </div>
        ) : (
          <STGuruChat />
        )}
      </main>
    </div>
  );
}
