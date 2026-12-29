import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { getDb, logViolationRecord } from "@/lib/store";

const violationSchema = z.object({
  attemptId: z.string().min(1),
  type: z.enum([
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "FULLSCREEN_EXIT",
    "COPY_PASTE_ATTEMPT",
    "DEVTOOLS_OPENED",
    "EXTENSION_DETECTED",
    "MULTI_MONITOR_DETECTED",
    "SCREEN_SHARE_ATTEMPT",
    "SHORTCUT_BLOCKED",
    "CONTEXT_MENU_BLOCKED",
    "HEARTBEAT_TIMEOUT",
    "CAMERA_BLOCKED",
    "MIC_BLOCKED",
    "NO_FACE_DETECTED",
    "MULTIPLE_PERSONS_DETECTED",
    "PHONE_DETECTED",
    "LOOKING_AWAY_DETECTED",
    "VOICE_ACTIVITY_DETECTED",
    "MULTIPLE_VOICES_DETECTED",
    "PARTIAL_SCREEN_SHARE",
    "SCREEN_SHARE_STOPPED",
    "SYNTHETIC_INPUT_DETECTED",
    "AUTO_TYPER_DETECTED",
    "IP_CHANGED",
    "MULTIPLE_DEVICE_LOGIN",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  message: z.string().min(1).max(300),
  evidenceImage: z.string().max(120000).optional(),
  metadata: z.record(z.unknown()).optional(),
  countAsStrike: z.boolean().default(true),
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
    const parsed = violationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid violation report." },
        { status: 400 }
      );
    }

    const user = db.users.find((u) => u.id === session.userId);
    const result = logViolationRecord({
      examId,
      attemptId: parsed.data.attemptId,
      userId: session.userId,
      studentName: session.name,
      rollNumber: user?.rollNumber,
      type: parsed.data.type,
      severity: parsed.data.severity,
      message: parsed.data.message,
      evidenceImage: parsed.data.evidenceImage,
      metadata: parsed.data.metadata,
      countAsStrike: parsed.data.countAsStrike,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to log violation." },
      { status: 500 }
    );
  }
}
