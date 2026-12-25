import { NextResponse } from "next/server";
import { z } from "zod";
import { runCodeAgainstProblem } from "@/lib/code-runner";
import { getDb, updateDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();
  const invite = (db.oaInvites ?? []).find((i) => i.token === token);
  if (!invite) {
    return NextResponse.json(
      { error: "Invalid or expired assessment link." },
      { status: 404 }
    );
  }

  const exam = db.exams.find((e) => e.id === invite.examId);
  if (!exam) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }

  const problems = db.problems
    .filter((p) => exam.problemIds.includes(p.id))
    .map((p) => ({
      ...p,
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  return NextResponse.json({ invite, exam, problems });
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("START"),
  }),
  z.object({
    action: z.literal("RUN"),
    problemId: z.string().min(1),
    language: z.enum(["JAVASCRIPT", "PYTHON", "CPP", "JAVA"]),
    code: z.string().min(1).max(50000),
  }),
  z.object({
    action: z.literal("VIOLATION"),
    countAsStrike: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("SUBMIT"),
  }),
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = getDb();
  const invite = (db.oaInvites ?? []).find((i) => i.token === token);
  if (!invite) {
    return NextResponse.json({ error: "Invalid invite link." }, { status: 404 });
  }
  const exam = db.exams.find((e) => e.id === invite.examId);
  if (!exam) {
    return NextResponse.json({ error: "Exam not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    if (parsed.data.action === "START") {
      let updated = invite;
      updateDb((state) => {
        const t = state.oaInvites.find((i) => i.token === token);
        if (t && t.status === "INVITED") {
          t.status = "IN_PROGRESS";
          t.startedAt = new Date().toISOString();
          updated = { ...t };
        }
      });
      return NextResponse.json({ invite: updated });
    }

    if (parsed.data.action === "VIOLATION") {
      const countAsStrike = parsed.data.countAsStrike;
      let updated = invite;
      let autoSubmitted = false;
      updateDb((state) => {
        const t = state.oaInvites.find((i) => i.token === token);
        if (!t || t.status === "COMPLETED") return;
        if (countAsStrike) t.strikes += 1;
        t.riskScore = Math.min(100, t.riskScore + 30);
        if (t.strikes >= exam.maxStrikes) {
          t.status = "COMPLETED";
          t.submittedAt = new Date().toISOString();
          autoSubmitted = true;
        }
        updated = { ...t };
      });
      return NextResponse.json({ invite: updated, autoSubmitted });
    }

    if (parsed.data.action === "SUBMIT") {
      let updated = invite;
      updateDb((state) => {
        const t = state.oaInvites.find((i) => i.token === token);
        if (t && t.status !== "COMPLETED") {
          t.status = "COMPLETED";
          t.submittedAt = new Date().toISOString();
          updated = { ...t };
        }
      });
      return NextResponse.json({ invite: updated });
    }

    // RUN action
    const runData = parsed.data;
    const problem = db.problems.find((p) => p.id === runData.problemId);
    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    const result = await runCodeAgainstProblem(
      problem,
      runData.language,
      runData.code
    );

    let updated = invite;
    if (result.status === "ACCEPTED") {
      updateDb((state) => {
        const t = state.oaInvites.find((i) => i.token === token);
        if (!t) return;
        if (!t.solvedProblemIds.includes(problem.id)) {
          t.solvedProblemIds.push(problem.id);
          t.score = t.solvedProblemIds.length * 50;
        }
        updated = { ...t };
      });
    }

    return NextResponse.json({ ...result, invite: updated });
  } catch {
    return NextResponse.json(
      { error: "Assessment action failed." },
      { status: 500 }
    );
  }
}
