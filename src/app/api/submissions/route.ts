import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { runCodeAgainstProblem } from "@/lib/code-runner";
import { getDb, updateDb } from "@/lib/store";

const submissionSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(["JAVASCRIPT", "PYTHON", "CPP", "JAVA"]),
  code: z.string().min(1).max(50000),
  attemptId: z.string().optional(),
  dryRun: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = submissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid submission payload." },
        { status: 400 }
      );
    }

    const db = getDb();
    const problem = db.problems.find((p) => p.id === parsed.data.problemId);
    if (!problem) {
      return NextResponse.json({ error: "Problem not found." }, { status: 404 });
    }

    const result = await runCodeAgainstProblem(
      problem,
      parsed.data.language,
      parsed.data.code
    );

    if (parsed.data.dryRun) {
      return NextResponse.json({
        dryRun: true,
        ...result,
      });
    }

    const subId = `sub_${crypto.randomBytes(6).toString("hex")}`;
    updateDb((state) => {
      state.submissions.unshift({
        id: subId,
        userId: session.userId,
        problemId: problem.id,
        attemptId: parsed.data.attemptId,
        language: parsed.data.language,
        code: parsed.data.code,
        status: result.status,
        passedCases: result.passedCases,
        totalCases: result.totalCases,
        runtimeMs: result.runtimeMs,
        output: result.output,
        createdAt: new Date().toISOString(),
      });

      if (parsed.data.attemptId) {
        const attempt = state.attempts.find(
          (a) => a.id === parsed.data.attemptId && a.userId === session.userId
        );
        if (attempt) {
          attempt.answers[problem.id] = {
            code: parsed.data.code,
            language: parsed.data.language,
          };
          if (result.status === "ACCEPTED") {
            const exam = state.exams.find((e) => e.id === attempt.examId);
            if (exam) {
              const acceptedIds = new Set(
                state.submissions
                  .filter(
                    (s) => s.attemptId === attempt.id && s.status === "ACCEPTED"
                  )
                  .map((s) => s.problemId)
              );
              attempt.score = acceptedIds.size * 50;
            }
          }
        }
      }
    });

    return NextResponse.json({
      submissionId: subId,
      ...result,
    });
  } catch {
    return NextResponse.json(
      { error: "Code evaluation failed." },
      { status: 500 }
    );
  }
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const submissions = db.submissions
    .filter((s) => s.userId === session.userId)
    .slice(0, 30);
  return NextResponse.json({ submissions });
}
