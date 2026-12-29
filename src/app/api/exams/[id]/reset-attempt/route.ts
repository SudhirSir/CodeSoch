import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession, hasRole } from "@/lib/auth";
import { getDb, resetExamAttemptRecord } from "@/lib/store";

const resetSchema = z.object({
  attemptId: z.string().min(1),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json(
      { error: "Only Super Admin or College Admin can reset a student's test." },
      { status: 403 }
    );
  }

  const { id: examId } = await context.params;
  const db = getDb();
  const exam = db.exams.find((e) => e.id === examId);
  if (!exam || !assertTenantAccess(session, exam.collegeId)) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid attemptId." },
        { status: 400 }
      );
    }

    const result = resetExamAttemptRecord({
      examId,
      attemptId: parsed.data.attemptId,
      adminId: session.userId,
      adminName: session.name,
    });

    if (!result.deleted) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      message: `Cleaned attempt for ${result.studentName} on "${result.examTitle}". Student can now restart the test.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to reset student attempt." },
      { status: 500 }
    );
  }
}
