import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { PracticeClient } from "@/components/PracticeClient";

export default async function PracticePage({
  searchParams,
}: {
  searchParams: Promise<{ problem?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const { problem } = await searchParams;
  const db = getDb();
  const problems = db.problems.map((p) => ({
    ...p,
    testCases: p.testCases.filter((tc) => !tc.isHidden),
    hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
  }));
  const solvedIds = Array.from(
    new Set(
      db.submissions
        .filter((s) => s.userId === session.userId && s.status === "ACCEPTED")
        .map((s) => s.problemId)
    )
  );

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
            CodeSoch Original SDE Sheet ({problems.length} Problems)
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            SDE Placement Coding Sheet &amp; IDE
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Practice curated interview problems across Arrays, Matrix, Hashing,
            Sliding Window, Two Pointers, Binary Search, Greedy, Stacks,
            Strings, and Dynamic Programming.
          </p>
        </div>
        <PracticeClient
          problems={problems}
          initialProblemId={problem}
          initialSolvedIds={solvedIds}
        />
      </main>
    </div>
  );
}
