import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { evaluateInterviewAnswer } from "@/lib/ai-coach";
import { INTERVIEW_TRACKS } from "@/lib/placement-data";
import { getDb, updateDb } from "@/lib/store";
import type { InterviewSession } from "@/lib/types";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const sessions = db.interviewSessions.filter(
    (s) => s.userId === session.userId
  );

  return NextResponse.json({
    tracks: INTERVIEW_TRACKS,
    sessions,
  });
}

const submitInterviewSchema = z.object({
  track: z.string().min(2),
  companyStyle: z.string().min(2).default("Product (FAANG-style)"),
  responses: z
    .array(
      z.object({
        question: z.string().min(5),
        answer: z.string().min(1),
      })
    )
    .min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = submitInterviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please answer all interview questions before submitting." },
        { status: 400 }
      );
    }

    const turns = parsed.data.responses.map((r) =>
      evaluateInterviewAnswer(r.question, r.answer)
    );

    const avg = Math.round(
      turns.reduce((s, t) => s + t.score, 0) / Math.max(1, turns.length)
    );
    const technicalScore = Math.min(100, avg + 2);
    const communicationScore = Math.max(30, avg - 2);
    const problemSolvingScore = avg;

    const summary =
      avg >= 80
        ? `Excellent mock interview performance (${avg}/100)! You demonstrated strong clarity, structured reasoning, and solid technical fundamentals for ${parsed.data.track}.`
        : avg >= 60
        ? `Promising performance (${avg}/100). Focus on deeper trade-off analysis, edge cases, and quantified results to stand out in ${parsed.data.companyStyle} rounds.`
        : `Needs focused practice (${avg}/100). Expand your answers using the STAR method and reinforce core OS/Networks/System Design concepts.`;

    const created: InterviewSession = {
      id: `int_${crypto.randomBytes(6).toString("hex")}`,
      userId: session.userId,
      collegeId: session.collegeId,
      track: parsed.data.track,
      companyStyle: parsed.data.companyStyle,
      status: "COMPLETED",
      overallScore: avg,
      technicalScore,
      communicationScore,
      problemSolvingScore,
      summary,
      turns,
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };

    updateDb((db) => {
      db.interviewSessions.unshift(created);
    });

    return NextResponse.json({ session: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to evaluate mock interview." },
      { status: 500 }
    );
  }
}
