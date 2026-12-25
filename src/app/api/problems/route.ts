import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import type { Problem } from "@/lib/types";

const createProblemSchema = z.object({
  title: z.string().min(3).max(120),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  category: z.string().min(2).max(60),
  description: z.string().min(10).max(2000),
  constraints: z.string().min(2).max(600),
  starterJs: z.string().min(5).max(3000),
  sampleInput: z.string().min(1).max(400),
  sampleExpected: z.string().min(1).max(400),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const problems = db.problems
    .filter(
      (p) =>
        !p.collegeId ||
        p.collegeId === session.collegeId ||
        session.role === "SUPER_ADMIN"
    )
    .map((p) => ({
      ...p,
      // Never expose hidden test case inputs/outputs to client
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  return NextResponse.json({ problems });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createProblemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid coding problem fields.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto
      .randomBytes(2)
      .toString("hex")}`;

    const created: Problem = {
      id: `prob_${crypto.randomBytes(5).toString("hex")}`,
      collegeId: session.role === "SUPER_ADMIN" ? null : session.collegeId,
      title: d.title,
      slug,
      difficulty: d.difficulty,
      category: d.category,
      description: d.description,
      constraints: d.constraints,
      starterJs: d.starterJs,
      starterPy: `def solve(*args):\n    # Write your Python solution here\n    pass\n`,
      starterCpp: `// Implement solve() in C++\n`,
      starterJava: `class Solution {\n    // Implement solve() in Java\n}\n`,
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      testCases: [
        {
          id: `tc_${crypto.randomBytes(4).toString("hex")}`,
          input: d.sampleInput,
          expected: d.sampleExpected,
          isHidden: false,
        },
      ],
    };

    updateDb((db) => {
      db.problems.unshift(created);
      addAuditLog(db, {
        collegeId: created.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "CODING_PROBLEM_CREATED",
        entity: "Problem",
        entityId: created.id,
        details: `Created coding problem '${created.title}' (${created.difficulty}).`,
      });
    });

    return NextResponse.json({ problem: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create coding problem." },
      { status: 500 }
    );
  }
}
