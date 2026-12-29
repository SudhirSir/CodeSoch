import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { createExamRecord, getDb } from "@/lib/store";

const createExamSchema = z.object({
  title: z.string().min(3).max(120),
  courseCode: z.string().min(2).max(20),
  description: z.string().min(5).max(500),
  durationMin: z.number().int().min(10).max(240).default(60),
  maxStrikes: z.number().int().min(1).max(10).default(3),
  requireFullscreen: z.boolean().default(true),
  blockCopyPaste: z.boolean().default(true),
  detectExtensions: z.boolean().default(true),
  detectScreenShare: z.boolean().default(true),
  requireSingleMonitor: z.boolean().default(true),
  requireCamera: z.boolean().default(true),
  requireMicrophone: z.boolean().default(true),
  requireSecureBrowser: z.boolean().default(false),
  requireMobileCam: z.boolean().default(false),
  problemIds: z.array(z.string()).min(1),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const exams =
    session.role === "SUPER_ADMIN"
      ? db.exams
      : db.exams.filter((e) => e.collegeId === session.collegeId);

  const enriched = exams.map((exam) => {
    const attempts = db.attempts.filter((a) => a.examId === exam.id);
    const violations = db.violations.filter((v) => v.examId === exam.id);
    const myAttempt = attempts.find((a) => a.userId === session.userId) ?? null;
    return {
      ...exam,
      attemptCount: attempts.length,
      flaggedCount: attempts.filter(
        (a) => a.status === "FLAGGED" || a.status === "AUTO_SUBMITTED"
      ).length,
      violationCount: violations.length,
      myAttempt,
    };
  });

  return NextResponse.json({ exams: enriched });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (
    !session ||
    !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])
  ) {
    return NextResponse.json(
      { error: "Only Faculty or Admins can create exams." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createExamSchema.safeParse({
      ...body,
      durationMin: Number(body.durationMin ?? 60),
      maxStrikes: Number(body.maxStrikes ?? 3),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid exam configuration.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const db = getDb();
    const targetCollegeId =
      session.collegeId ?? body.collegeId ?? db.colleges[0]?.id ?? "col_nitd";

    const exam = createExamRecord({
      ...parsed.data,
      collegeId: targetCollegeId,
      creatorId: session.userId,
      creatorName: session.name,
    });

    return NextResponse.json({ exam }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create exam." },
      { status: 500 }
    );
  }
}
