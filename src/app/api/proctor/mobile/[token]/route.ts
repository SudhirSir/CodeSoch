import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, updateDb } from "@/lib/store";

const mobileSnapSchema = z.object({
  image: z.string().min(20).max(160000),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();
  const attempt = db.attempts.find((a) => a.mobileCamToken === token);
  if (!attempt) {
    return NextResponse.json({ error: "Invalid or expired mobile camera link." }, { status: 404 });
  }
  const exam = db.exams.find((e) => e.id === attempt.examId);
  return NextResponse.json({
    ok: true,
    studentName: attempt.studentName,
    examTitle: exam?.title ?? "CodeSoch Proctored Exam",
    snapshotCount: attempt.mobileSnapshots?.length ?? 0,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  try {
    const body = await req.json();
    const parsed = mobileSnapSchema.safeParse(body);
    if (!parsed.success || !parsed.data.image.startsWith("data:image/")) {
      return NextResponse.json({ error: "Invalid snapshot image." }, { status: 400 });
    }

    let ok = false;
    let count = 0;
    updateDb((db) => {
      const att = db.attempts.find((a) => a.mobileCamToken === token);
      if (!att) return;
      if (!att.mobileSnapshots) att.mobileSnapshots = [];
      att.mobileSnapshots.unshift({
        ts: new Date().toISOString(),
        image: parsed.data.image,
      });
      if (att.mobileSnapshots.length > 24) att.mobileSnapshots.pop();
      count = att.mobileSnapshots.length;
      ok = true;
    });

    if (!ok) {
      return NextResponse.json({ error: "Invalid mobile camera link." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, count });
  } catch {
    return NextResponse.json({ error: "Failed to upload mobile snapshot." }, { status: 500 });
  }
}
