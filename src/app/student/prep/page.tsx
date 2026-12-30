import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CATEGORY_META, PRACTICE_QUESTIONS } from "@/lib/placement-data";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { PrepHubClient } from "@/components/PrepHubClient";
import type { PrepCategory } from "@/lib/types";

const CATS: Exclude<PrepCategory, "CODING">[] = [
  "APTITUDE",
  "ENGLISH_VERBAL",
  "OS",
  "NETWORKS",
  "SYSTEM_DESIGN",
];

export default async function PrepHubPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const db = getDb();
  const myAttempts = db.practiceAttempts.filter(
    (a) => a.userId === session.userId
  );

  const categories = CATS.map((key) => {
    const attempts = myAttempts.filter((a) => a.category === key);
    return {
      key,
      ...CATEGORY_META[key],
      questionCount: PRACTICE_QUESTIONS.filter((q) => q.category === key).length,
      attemptCount: attempts.length,
      bestAccuracy:
        attempts.length === 0
          ? null
          : Math.max(...attempts.map((a) => a.accuracyPct)),
    };
  });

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
            TPC Placement Preparation
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Practice Test Suite
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Aptitude, English &amp; Verbal, Operating Systems, Computer Networks,
            and System Design — runs inside the locked{" "}
            <strong>Exam Arena</strong> right in Chrome with mandatory Camera,
            Mic, Entire Screen Share, live AI proctoring, 4-warning auto-submit,
            and ST Guru Ji disabled.
          </p>
        </div>
        <PrepHubClient categories={categories} />
      </main>
    </div>
  );
}
