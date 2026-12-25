import { NextResponse } from "next/server";
import { assertTenantAccess, getSession, hasRole } from "@/lib/auth";
import { getDb, getOrCreateAttempt } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const exam = db.exams.find((e) => e.id === id);
  if (!exam) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }

  if (!assertTenantAccess(session, exam.collegeId)) {
    return NextResponse.json(
      { error: "Forbidden: cross-college access blocked." },
      { status: 403 }
    );
  }

  const problems = db.problems
    .filter((p) => exam.problemIds.includes(p.id))
    .map((p) => ({
      ...p,
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  if (session.role === "STUDENT") {
    const user = db.users.find((u) => u.id === session.userId);
    const attempt = getOrCreateAttempt({
      exam,
      userId: session.userId,
      studentName: session.name,
      rollNumber: user?.rollNumber,
    });
    const myViolations = db.violations.filter((v) => v.attemptId === attempt.id);
    return NextResponse.json({
      exam,
      problems,
      attempt,
      violations: myViolations,
    });
  }

  // Faculty / Admin monitor view
  const attempts = db.attempts.filter((a) => a.examId === exam.id);
  const violations = db.violations.filter((v) => v.examId === exam.id);
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ exam, problems, attempts, violations });
}
