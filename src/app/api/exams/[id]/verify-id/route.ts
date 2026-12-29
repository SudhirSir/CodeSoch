import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";

const verifySchema = z.object({
  attemptId: z.string().min(1),
  photoDataUrl: z.string().min(20).max(160000),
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

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success || !parsed.data.photoDataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Valid camera selfie image is required." },
        { status: 400 }
      );
    }

    let updated = null as ReturnType<typeof getDb>["attempts"][number] | null;
    updateDb((state) => {
      const att = state.attempts.find(
        (a) => a.id === parsed.data.attemptId && a.examId === examId && a.userId === session.userId
      );
      if (!att) return;
      att.idVerified = true;
      att.idPhotoSnapshot = parsed.data.photoDataUrl;
      att.idVerifiedAt = new Date().toISOString();

      const usr = state.users.find((u) => u.id === session.userId);
      if (usr && !usr.referencePhotoUrl) {
        usr.referencePhotoUrl = parsed.data.photoDataUrl;
      }

      addAuditLog(state, {
        collegeId: att.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "ID_SELFIE_VERIFIED",
        entity: "ExamAttempt",
        entityId: att.id,
        details: `Live ID verification selfie captured before starting '${exam.title}'.`,
      });
      updated = { ...att };
    });

    if (!updated) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, attempt: updated });
  } catch {
    return NextResponse.json({ error: "Failed to save ID selfie." }, { status: 500 });
  }
}
