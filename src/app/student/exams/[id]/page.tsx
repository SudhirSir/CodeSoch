import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { getDb, getOrCreateAttempt } from "@/lib/store";
import { ExamArenaClient } from "@/components/ExamArenaClient";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const { id } = await params;
  const db = getDb();
  const exam = db.exams.find((e) => e.id === id);
  if (!exam || !assertTenantAccess(session, exam.collegeId)) {
    notFound();
  }

  const user = db.users.find((u) => u.id === session.userId);
  const attempt = getOrCreateAttempt({
    exam,
    userId: session.userId,
    studentName: session.name,
    rollNumber: user?.rollNumber,
  });

  const problems = db.problems
    .filter((p) => exam.problemIds.includes(p.id))
    .map((p) => ({
      ...p,
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  const violations = db.violations.filter((v) => v.attemptId === attempt.id);
  const reqHeaders = await headers();
  const isSecureBrowserClient = reqHeaders.get("x-codesoch-kiosk") === "1";

  return (
    <ExamArenaClient
      exam={exam}
      problems={problems}
      initialAttempt={attempt}
      initialViolations={violations}
      isSecureBrowserClient={isSecureBrowserClient}
    />
  );
}
