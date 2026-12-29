import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession, hasRole } from "@/lib/auth";
import { getDb, recordHumanReviewDecision } from "@/lib/store";

const reviewSchema = z.object({
  attemptId: z.string().min(1),
  decision: z.enum(["CLEARED", "DISQUALIFIED"]),
  notes: z.string().max(400).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json(
      { error: "Only faculty or admins can submit human review decisions." },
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
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid review decision payload." },
        { status: 400 }
      );
    }

    const updated = recordHumanReviewDecision({
      examId,
      attemptId: parsed.data.attemptId,
      reviewerId: session.userId,
      reviewerName: session.name,
      decision: parsed.data.decision,
      notes: parsed.data.notes,
    });

    if (!updated) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    return NextResponse.json({ attempt: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to save human review decision." },
      { status: 500 }
    );
  }
}
