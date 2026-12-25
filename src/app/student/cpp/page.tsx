import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CPP_COURSE_UNITS } from "@/lib/cpp-course";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { CppCourseClient } from "@/components/CppCourseClient";
import { STGuruFloatingButton } from "@/components/STGuruWidget";

export default async function StudentCppCoursePage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const completed = db.cppCompletedUnits?.[session.userId] ?? [];
  const settings = db.cppSettings ?? {
    sequentialLock: true,
    adminUnlockedUnits: [1],
    adminLockedUnits: [],
  };

  const unlocked: number[] = [];
  for (let u = 1; u <= 6; u++) {
    if (settings.adminLockedUnits.includes(u)) continue;
    if (!settings.sequentialLock || settings.adminUnlockedUnits.includes(u)) {
      unlocked.push(u);
      continue;
    }
    if (u === 1 || completed.includes(u - 1)) unlocked.push(u);
  }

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
            Academic Course · SUDHIR TUTORIALS
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Object-Oriented Programming with C++ (6 Units)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Detailed notes with runnable examples, 30 coding problems (5 per
            unit), and 60 MCQs (10 per unit) with sequential unit unlocking.
          </p>
        </div>
        <CppCourseClient
          units={CPP_COURSE_UNITS}
          initialCompleted={completed}
          initialUnlocked={unlocked}
        />
      </main>
      {!hasActiveExam && <STGuruFloatingButton />}
    </div>
  );
}
