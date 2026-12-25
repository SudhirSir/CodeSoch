import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { LearnClient } from "@/components/LearnClient";

export default async function LearnPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const completed = db.completedLessons[session.userId] ?? [];

  // Show only courses assigned to student's college/TPC (+ global courses)
  const courses =
    session.role === "SUPER_ADMIN"
      ? db.courses
      : db.courses.filter((c) => {
          const assigned = c.assignedCollegeIds ?? [];
          if (assigned.length === 0 && !c.collegeId) return true;
          if (session.collegeId && c.collegeId === session.collegeId) return true;
          return session.collegeId ? assigned.includes(session.collegeId) : false;
        });

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
        activePortal={session.activePortal}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Assigned Courses · {session.collegeName}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Guided Courses &amp; Study Material
          </h1>
        </div>
        <LearnClient courses={courses} initialCompleted={completed} />
      </main>
    </div>
  );
}
