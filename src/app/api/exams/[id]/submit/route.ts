import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";

const submitSchema = z.object({
  attemptId: z.string().min(1),
  reason: z.enum(["MANUAL", "TIME_EXPIRED", "FACULTY_FORCE"]).default("MANUAL"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: examId } = await context.params;
  const db = getDb();
  const exam = db.exams.find((e) => e.id === examId);
  if (!exam || !assertTenantAccess(session, exam.collegeId)) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }

  const body = await req.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let submittedAttempt = null;
  updateDb((state) => {
    const attempt = state.attempts.find(
      (a) => a.id === parsed.data.attemptId && a.examId === examId
    );
    if (!attempt) return;
    if (
      session.role === "STUDENT" &&
      attempt.userId !== session.userId
    ) {
      return;
    }
    attempt.status =
      parsed.data.reason === "MANUAL" ? "SUBMITTED" : "AUTO_SUBMITTED";
    attempt.submittedAt = new Date().toISOString();
    submittedAttempt = { ...attempt };
    addAuditLog(state, {
      collegeId: attempt.collegeId,
      userId: session.userId,
      userName: session.name,
      action:
        parsed.data.reason === "FACULTY_FORCE"
          ? "EXAM_FORCE_SUBMITTED"
          : "EXAM_SUBMITTED",
      entity: "ExamAttempt",
      entityId: attempt.id,
      details: `Exam '${exam.title}' finalized (${parsed.data.reason}) for ${attempt.studentName}.`,
    });
  });

  if (!submittedAttempt) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }

  return NextResponse.json({ attempt: submittedAttempt });
}
