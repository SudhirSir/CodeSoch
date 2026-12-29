import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { getClientIp } from "@/lib/rate-limit";
import { getDb, logViolationRecord, updateDb } from "@/lib/store";

const heartbeatSchema = z.object({
  attemptId: z.string().min(1),
  problemId: z.string().optional(),
  code: z.string().max(40000).optional(),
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
    const parsed = heartbeatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid heartbeat." }, { status: 400 });
    }

    const currentIp = getClientIp(req);
    const user = db.users.find((u) => u.id === session.userId);
    let ipChanged = false;
    let sessionHijacked = false;

    updateDb((state) => {
      const att = state.attempts.find(
        (a) => a.id === parsed.data.attemptId && a.examId === examId && a.userId === session.userId
      );
      if (!att) return;

      att.lastHeartbeat = new Date().toISOString();

      // Track start IP and detect mid-exam IP anomaly
      if (!att.startIp) att.startIp = currentIp;
      if (att.startIp !== currentIp && att.lastIp !== currentIp) {
        ipChanged = true;
      }
      att.lastIp = currentIp;

      // Single-device session lock check
      if (session.sid && user?.activeSessionId && session.sid !== user.activeSessionId) {
        sessionHijacked = true;
      }

      // Record periodic code replay snapshot (capped at last 40 snapshots)
      if (parsed.data.problemId && typeof parsed.data.code === "string") {
        att.answers[parsed.data.problemId] = {
          code: parsed.data.code,
          language: att.answers[parsed.data.problemId]?.language ?? "JAVASCRIPT",
        };
        if (!att.codeReplay) att.codeReplay = [];
        const lastSnap = att.codeReplay[att.codeReplay.length - 1];
        if (!lastSnap || lastSnap.code !== parsed.data.code) {
          att.codeReplay.push({
            ts: new Date().toISOString(),
            problemId: parsed.data.problemId,
            code: parsed.data.code,
            len: parsed.data.code.length,
          });
          if (att.codeReplay.length > 40) att.codeReplay.shift();
        }
      }
    });

    if (ipChanged) {
      logViolationRecord({
        examId,
        attemptId: parsed.data.attemptId,
        userId: session.userId,
        studentName: session.name,
        rollNumber: user?.rollNumber,
        type: "IP_CHANGED",
        severity: "HIGH",
        message: `Mid-exam network/IP change detected (now ${currentIp}). Flagged for human review.`,
        metadata: { currentIp, flaggedForHumanReview: true },
        countAsStrike: true,
      });
    }

    if (sessionHijacked) {
      logViolationRecord({
        examId,
        attemptId: parsed.data.attemptId,
        userId: session.userId,
        studentName: session.name,
        rollNumber: user?.rollNumber,
        type: "MULTIPLE_DEVICE_LOGIN",
        severity: "CRITICAL",
        message: "Account logged in from another device/browser during active exam! Single-device session lock triggered.",
        metadata: { flaggedForHumanReview: true },
        countAsStrike: true,
      });
    }

    return NextResponse.json({
      ok: true,
      ipChanged,
      sessionHijacked,
      mobileSnapshotCount:
        getDb().attempts.find((a) => a.id === parsed.data.attemptId)?.mobileSnapshots?.length ?? 0,
    });
  } catch {
    return NextResponse.json({ error: "Heartbeat failed." }, { status: 500 });
  }
}
