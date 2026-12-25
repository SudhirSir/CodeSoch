import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { PRACTICE_QUESTIONS } from "@/lib/placement-data";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import type { PracticeQuestion } from "@/lib/types";

const createQuestionSchema = z.object({
  category: z.enum([
    "APTITUDE",
    "ENGLISH_VERBAL",
    "OS",
    "NETWORKS",
    "SYSTEM_DESIGN",
  ]),
  topic: z.string().min(2).max(80),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  prompt: z.string().min(8).max(800),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(3).max(600),
});

export async function GET() {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const db = getDb();
  const custom = db.customQuestions ?? [];
  return NextResponse.json({
    customQuestions: custom,
    totalQuestions: PRACTICE_QUESTIONS.length + custom.length,
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createQuestionSchema.safeParse({
      ...body,
      correctIndex: Number(body.correctIndex ?? 0),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question fields.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const question: PracticeQuestion = {
      id: `cq_${crypto.randomBytes(5).toString("hex")}`,
      ...parsed.data,
    };

    updateDb((db) => {
      if (!Array.isArray(db.customQuestions)) db.customQuestions = [];
      db.customQuestions.unshift(question);
      addAuditLog(db, {
        collegeId: session.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "MCQ_QUESTION_CREATED",
        entity: "PracticeQuestion",
        entityId: question.id,
        details: `Added [${question.category}] question: '${question.topic}'.`,
      });
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create question." },
      { status: 500 }
    );
  }
}
