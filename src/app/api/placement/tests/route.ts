import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { CATEGORY_META, PRACTICE_QUESTIONS } from "@/lib/placement-data";
import { getDb, updateDb } from "@/lib/store";

const VALID_CATEGORIES = [
  "APTITUDE",
  "ENGLISH_VERBAL",
  "OS",
  "NETWORKS",
  "SYSTEM_DESIGN",
] as const;

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const db = getDb();
  const allQuestions = [...(db.customQuestions ?? []), ...PRACTICE_QUESTIONS];
  const myAttempts = db.practiceAttempts.filter(
    (a) => a.userId === session.userId
  );

  if (category && (VALID_CATEGORIES as readonly string[]).includes(category)) {
    const questions = allQuestions
      .filter((q) => q.category === category)
      .map(({ correctIndex: _c, explanation: _e, ...safe }) => safe);
    return NextResponse.json({
      category,
      meta: CATEGORY_META[category as (typeof VALID_CATEGORIES)[number]],
      questions,
    });
  }

  const categories = VALID_CATEGORIES.map((cat) => {
    const attempts = myAttempts.filter((a) => a.category === cat);
    const best =
      attempts.length === 0
        ? null
        : Math.max(...attempts.map((a) => a.accuracyPct));
    return {
      key: cat,
      ...CATEGORY_META[cat],
      questionCount: allQuestions.filter((q) => q.category === cat).length,
      attemptCount: attempts.length,
      bestAccuracy: best,
    };
  });

  return NextResponse.json({ categories, attempts: myAttempts.slice(0, 15) });
}

const submitSchema = z.object({
  category: z.enum(VALID_CATEGORIES),
  answers: z.record(z.string(), z.number().int().min(0).max(5)),
  timeTakenSec: z.number().int().min(1).max(7200).default(120),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test submission." },
        { status: 400 }
      );
    }

    const dbRef = getDb();
    const questions = [...(dbRef.customQuestions ?? []), ...PRACTICE_QUESTIONS].filter(
      (q) => q.category === parsed.data.category
    );

    let score = 0;
    const weakSet = new Set<string>();
    const review = questions.map((q) => {
      const selected = parsed.data.answers[q.id];
      const correct = selected === q.correctIndex;
      if (correct) score++;
      else weakSet.add(q.topic);
      return {
        questionId: q.id,
        prompt: q.prompt,
        topic: q.topic,
        selectedIndex: selected ?? -1,
        correctIndex: q.correctIndex,
        correct,
        explanation: q.explanation,
      };
    });

    const totalQuestions = questions.length;
    const accuracyPct =
      totalQuestions === 0 ? 0 : Math.round((score / totalQuestions) * 100);
    const attemptId = `pa_${crypto.randomBytes(6).toString("hex")}`;

    updateDb((db) => {
      db.practiceAttempts.unshift({
        id: attemptId,
        userId: session.userId,
        collegeId: session.collegeId,
        category: parsed.data.category,
        score,
        totalQuestions,
        accuracyPct,
        timeTakenSec: parsed.data.timeTakenSec,
        weakTopics: Array.from(weakSet),
        createdAt: new Date().toISOString(),
      });
    });

    return NextResponse.json({
      attemptId,
      category: parsed.data.category,
      score,
      totalQuestions,
      accuracyPct,
      weakTopics: Array.from(weakSet),
      review,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to grade practice test." },
      { status: 500 }
    );
  }
}
