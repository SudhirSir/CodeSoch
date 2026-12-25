import type {
  InterviewSession,
  InterviewTurn,
  PracticeTestAttempt,
  PrepCategory,
  Submission,
} from "./types";

/**
 * Evaluates a candidate's mock interview answer using structured rubric heuristics.
 * If GEMINI_API_KEY is configured in production, this function can be upgraded to
 * call the Gemini API directly with the same return contract.
 */
export function evaluateInterviewAnswer(
  question: string,
  answer: string
): InterviewTurn {
  const cleaned = answer.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = cleaned.toLowerCase();

  const technicalSignals = [
    "complexity",
    "o(",
    "cache",
    "redis",
    "queue",
    "index",
    "b-tree",
    "tcp",
    "http",
    "dns",
    "tls",
    "thread",
    "process",
    "memory",
    "deadlock",
    "load balanc",
    "database",
    "postgres",
    "shard",
    "api",
    "scale",
    "latency",
    "async",
    "docker",
    "trade-off",
    "tradeoff",
    "metric",
  ];
  const structureSignals = [
    "first",
    "second",
    "finally",
    "because",
    "therefore",
    "for example",
    "result",
    "measured",
    "improved",
    "team",
    "approach",
    "solution",
  ];

  const techHits = technicalSignals.filter((k) => lower.includes(k)).length;
  const structHits = structureSignals.filter((k) => lower.includes(k)).length;

  let score = 38;
  if (wordCount >= 18) score += 12;
  if (wordCount >= 40) score += 12;
  if (wordCount >= 75) score += 6;
  score += Math.min(20, techHits * 4);
  score += Math.min(12, structHits * 4);
  score = Math.min(96, Math.max(25, score));

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (techHits >= 2) {
    strengths.push("Used relevant technical terminology and concrete engineering concepts.");
  } else {
    improvements.push("Anchor your answer with specific CS/system terms (e.g., time complexity, caching, indexing, TCP/HTTP).");
  }

  if (structHits >= 1) {
    strengths.push("Structured explanation with clear reasoning or examples.");
  } else {
    improvements.push("Use the STAR method (Situation → Task → Action → Result) or numbered steps for clarity.");
  }

  if (wordCount >= 35) {
    strengths.push("Good answer depth suitable for a technical interview round.");
  } else {
    improvements.push("Elaborate more (aim for 40–90 words) with measurable impact and edge cases.");
  }

  const feedback =
    score >= 80
      ? "Strong, interview-ready response. You communicated trade-offs clearly and demonstrated solid fundamentals."
      : score >= 60
      ? "Good foundation! Add sharper technical depth, edge-case handling, and a concrete metric/result to reach top-tier product company bar."
      : "Too brief or high-level right now. Practice walking through concrete steps, trade-offs, and core computer science fundamentals.";

  return { question, answer: cleaned, score, feedback, strengths, improvements };
}

export interface CategoryScore {
  category: PrepCategory;
  label: string;
  score: number; // 0-100
  attempts: number;
  status: "STRONG" | "AVERAGE" | "NEEDS_WORK" | "NOT_STARTED";
}

export interface StudentAIReport {
  userId: string;
  readinessScore: number; // 0-100 overall placement readiness
  band: "Placement Ready" | "Almost Ready" | "Needs Focused Prep" | "Just Starting";
  categoryScores: CategoryScore[];
  interviewAvg: number;
  strongAreas: string[];
  weakAreas: string[];
  actionPlan: string[];
  aiSummary: string;
}

const LABELS: Record<PrepCategory, string> = {
  CODING: "Coding & DSA",
  APTITUDE: "Aptitude",
  ENGLISH_VERBAL: "English & Verbal",
  OS: "Operating Systems",
  NETWORKS: "Computer Networks",
  SYSTEM_DESIGN: "System Design",
};

function classify(score: number, attempts: number): CategoryScore["status"] {
  if (attempts === 0) return "NOT_STARTED";
  if (score >= 75) return "STRONG";
  if (score >= 55) return "AVERAGE";
  return "NEEDS_WORK";
}

export function buildStudentAIReport(input: {
  userId: string;
  submissions: Submission[];
  practiceAttempts: PracticeTestAttempt[];
  interviewSessions: InterviewSession[];
}): StudentAIReport {
  const userSubs = input.submissions.filter((s) => s.userId === input.userId);
  const userPractice = input.practiceAttempts.filter(
    (p) => p.userId === input.userId
  );
  const userInterviews = input.interviewSessions.filter(
    (i) => i.userId === input.userId && i.status === "COMPLETED"
  );

  // Coding score derived from accepted rate + solved breadth
  const acceptedSubs = userSubs.filter((s) => s.status === "ACCEPTED");
  const uniqueSolved = new Set(acceptedSubs.map((s) => s.problemId)).size;
  const codingScore =
    userSubs.length === 0
      ? 0
      : Math.min(
          100,
          Math.round(
            (acceptedSubs.length / userSubs.length) * 60 +
              Math.min(4, uniqueSolved) * 10
          )
        );

  const categoryScores: CategoryScore[] = [
    {
      category: "CODING",
      label: LABELS.CODING,
      score: codingScore,
      attempts: userSubs.length,
      status: classify(codingScore, userSubs.length),
    },
  ];

  const nonCodingCats: Exclude<PrepCategory, "CODING">[] = [
    "APTITUDE",
    "ENGLISH_VERBAL",
    "OS",
    "NETWORKS",
    "SYSTEM_DESIGN",
  ];

  for (const cat of nonCodingCats) {
    const rows = userPractice.filter((r) => r.category === cat);
    const avg =
      rows.length === 0
        ? 0
        : Math.round(
            rows.reduce((sum, r) => sum + r.accuracyPct, 0) / rows.length
          );
    categoryScores.push({
      category: cat,
      label: LABELS[cat],
      score: avg,
      attempts: rows.length,
      status: classify(avg, rows.length),
    });
  }

  const interviewAvg =
    userInterviews.length === 0
      ? 0
      : Math.round(
          userInterviews.reduce((s, i) => s + i.overallScore, 0) /
            userInterviews.length
        );

  // Weighted readiness across all areas that contribute to campus placements
  const activeSignals = [
    ...categoryScores.filter((c) => c.attempts > 0).map((c) => c.score),
    ...(userInterviews.length > 0 ? [interviewAvg] : []),
  ];
  const rawAvg =
    activeSignals.length === 0
      ? 0
      : activeSignals.reduce((a, b) => a + b, 0) / activeSignals.length;
  const coverageBonus = Math.min(1, activeSignals.length / 6);
  const readinessScore = Math.round(rawAvg * (0.65 + 0.35 * coverageBonus));

  const band: StudentAIReport["band"] =
    readinessScore >= 78
      ? "Placement Ready"
      : readinessScore >= 58
      ? "Almost Ready"
      : readinessScore >= 35
      ? "Needs Focused Prep"
      : "Just Starting";

  const strongAreas = categoryScores
    .filter((c) => c.status === "STRONG")
    .map((c) => c.label);
  if (userInterviews.length > 0 && interviewAvg >= 75) {
    strongAreas.push("AI Mock Interviews");
  }

  const weakAreas = categoryScores
    .filter((c) => c.status === "NEEDS_WORK")
    .map((c) => c.label);
  const unstartedAreas = categoryScores
    .filter((c) => c.status === "NOT_STARTED")
    .map((c) => c.label);

  const actionPlan: string[] = [];
  if (weakAreas.length > 0) {
    actionPlan.push(
      `Priority Fix: Retake targeted practice sets in ${weakAreas.join(", ")} until you hit ≥ 75% accuracy.`
    );
  }
  if (unstartedAreas.length > 0) {
    actionPlan.push(
      `Close Coverage Gaps: Attempt baseline diagnostic tests in ${unstartedAreas
        .slice(0, 3)
        .join(", ")}.`
    );
  }
  if (userInterviews.length === 0) {
    actionPlan.push(
      "Complete your first AI Mock Interview (SDE-1 Full Stack or HR) to unlock communication & technical rubric scoring."
    );
  } else if (interviewAvg < 75) {
    actionPlan.push(
      "Repeat an AI Mock Interview focusing on STAR storytelling, time/space complexity, and system trade-offs."
    );
  }
  if (codingScore < 75) {
    actionPlan.push(
      "Solve at least 2 DSA problems daily in the Practice IDE covering Hashing, Stacks, and Dynamic Programming."
    );
  }
  if (actionPlan.length === 0) {
    actionPlan.push(
      "Maintain momentum with timed full-length proctored mocks and Hard System Design scenarios."
    );
  }

  const aiSummary =
    readinessScore >= 75
      ? `Strong placement profile (${readinessScore}% readiness). ${
          strongAreas.length > 0
            ? `Standout strengths in ${strongAreas.join(", ")}. `
            : ""
        }Focus on timed mocks and edge-case polish before campus drives.`
      : readinessScore >= 45
      ? `Solid progress (${readinessScore}% readiness). You are building momentum, but targeted improvement in ${
          weakAreas[0] ?? unstartedAreas[0] ?? "core CS & interviews"
        } will lift your shortlisting odds significantly.`
      : `Early stage (${readinessScore}% readiness). Start with diagnostic tests across Aptitude, OS, Networks, and Coding so the AI Coach can personalize your weekly sprint.`;

  return {
    userId: input.userId,
    readinessScore,
    band,
    categoryScores,
    interviewAvg,
    strongAreas,
    weakAreas,
    actionPlan,
    aiSummary,
  };
}
