import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { INTERVIEW_TRACKS } from "@/lib/placement-data";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { InterviewClient } from "@/components/InterviewClient";

export default async function InterviewPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const sessions = db.interviewSessions.filter(
    (s) => s.userId === session.userId
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Interview Preparation
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            AI Mock Interview Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Practice Technical, Core CS, System Design, and HR rounds with
            instant rubric scoring and concrete feedback.
          </p>
        </div>
        <InterviewClient tracks={INTERVIEW_TRACKS} initialSessions={sessions} />
      </main>
    </div>
  );
}
