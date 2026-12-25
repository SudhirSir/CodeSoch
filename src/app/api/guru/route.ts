import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/store";

const askSchema = z.object({
  question: z.string().min(2).max(1200),
  inActiveTest: z.boolean().optional(),
});

function getActiveExamForUser(userId: string) {
  const db = getDb();
  const activeAttempt = db.attempts.find(
    (a) =>
      a.userId === userId &&
      (a.status === "IN_PROGRESS" || a.status === "FLAGGED")
  );
  if (!activeAttempt) return null;
  const exam = db.exams.find((e) => e.id === activeAttempt.examId);
  return {
    attemptId: activeAttempt.id,
    examId: activeAttempt.examId,
    examTitle: exam?.title ?? "Proctored Exam",
  };
}

function generateGuruAnswer(question: string): {
  reply: string;
  topic: string;
} {
  const q = question.toLowerCase();

  if (q.includes("two sum") || q.includes("hash") || q.includes("map")) {
    return {
      topic: "DSA · Arrays & Hashing",
      reply:
        "Great question! Instead of nested loops O(n²), use a Hash Map to store each number and its index as you scan once:\n\n1. Compute `need = target - nums[i]`.\n2. If `seen.has(need)`, return `[seen.get(need), i]`.\n3. Otherwise save `seen.set(nums[i], i)`.\n\nTime: O(n), Space: O(n). Edge case: check `seen.has(need)` before inserting the current element so you never reuse the same index.",
    };
  }
  if (q.includes("deadlock") || q.includes("coffman") || q.includes("os") || q.includes("operating system")) {
    return {
      topic: "Operating Systems",
      reply:
        "For a deadlock to occur, all 4 Coffman conditions must hold simultaneously:\n\n1. **Mutual Exclusion** — resource held by one process at a time.\n2. **Hold & Wait** — process holds one resource while waiting for another.\n3. **No Preemption** — resources cannot be forcibly taken.\n4. **Circular Wait** — cycle of processes waiting on each other.\n\nTo prevent deadlock, break any one condition (most commonly Circular Wait via strict resource ordering).",
    };
  }
  if (q.includes("tcp") || q.includes("udp") || q.includes("network") || q.includes("osi") || q.includes("dns") || q.includes("http")) {
    return {
      topic: "Computer Networks",
      reply:
        "Quick comparison for interviews:\n\n• **TCP**: Connection-oriented (3-way handshake SYN → SYN-ACK → ACK), reliable, ordered delivery, congestion control. Used for HTTP/HTTPS, SSH, DB traffic.\n• **UDP**: Connectionless, minimal overhead, faster but no delivery guarantee. Used for live streaming, gaming, DNS queries.\n\nTip: Always explain the latency vs. reliability trade-off when asked which to pick.",
    };
  }
  if (q.includes("system design") || q.includes("scale") || q.includes("redis") || q.includes("cache") || q.includes("load balanc")) {
    return {
      topic: "System Design",
      reply:
        "When answering a System Design question in campus placements, follow this 4-step structure:\n\n1. **Clarify requirements** (users, read/write ratio, latency target).\n2. **High-level architecture** (CDN → Load Balancer → Stateless API → Redis Cache → DB with read replicas).\n3. **Handle bottlenecks** (PgBouncer pooling, async queues for spikes, cache-aside with TTL).\n4. **Trade-offs** (CAP theorem, consistency vs availability, cost).",
    };
  }
  if (q.includes("parenthes") || q.includes("stack") || q.includes("bracket")) {
    return {
      topic: "DSA · Stacks",
      reply:
        "Whenever the most recently opened item must close first, use a **Stack (LIFO)**:\n\n• Push opening brackets `'('`, `'{'`, `'['`.\n• On a closing bracket, pop the top and verify it matches.\n• At the end, the string is valid only if `stack.length === 0`.\n\nTime: O(n), Space: O(n).",
    };
  }
  if (q.includes("aptitude") || q.includes("probability") || q.includes("percent") || q.includes("time and work")) {
    return {
      topic: "Quantitative Aptitude",
      reply:
        "Core formulas worth memorizing before placement tests:\n\n• **Time & Work**: Combined rate = 1/A + 1/B.\n• **% Change**: `(New − Old) / Old × 100`.\n• **Speed**: `m/s × 18/5 = km/h`.\n• **Probability**: `Favorable outcomes / Total outcomes`.\n\nPractice with a 60-second timer per question under **TPC Tests → Aptitude**.",
    };
  }
  if (q.includes("interview") || q.includes("hr") || q.includes("introduce") || q.includes("tell me about yourself")) {
    return {
      topic: "Placement & HR Prep",
      reply:
        "Use a crisp 60-second structure for **'Tell me about yourself'**:\n\n1. **Present**: Branch, year, core technical stack.\n2. **Proof**: 1–2 concrete projects or internships with measurable results.\n3. **Goal**: Why this role & what excites you about their engineering work.\n\nFor behavioral questions, stick to **STAR** (Situation → Task → Action → Result). Try a timed round in **AI Interview**!",
    };
  }
  if (q.includes("kadane") || q.includes("subarray") || q.includes("dp") || q.includes("dynamic")) {
    return {
      topic: "DSA · Dynamic Programming",
      reply:
        "For **Maximum Subarray Sum (Kadane's Algorithm)**:\n\nAt each index `i`, either extend the previous subarray or start fresh at `nums[i]`:\n`curr = Math.max(nums[i], curr + nums[i])`\n`best = Math.max(best, curr)`\n\nTime: O(n), Space: O(1). Works even when all elements are negative because `curr` and `best` initialize to `nums[0]`.",
    };
  }

  return {
    topic: "ST Guru Ji · SUDHIR TUTORIALS",
    reply:
      "Here is how I recommend tackling this:\n\n1. Break the concept into input → core logic → edge cases.\n2. Write out a small dry-run example by hand before coding.\n3. Compare brute-force complexity vs. optimal complexity (Hash Map, Two Pointers, Stack, or Binary Search).\n\nYou can ask me specifically about **Two Sum**, **Kadane's DP**, **Valid Parentheses**, **Deadlocks/OS**, **TCP/UDP**, **System Design**, **Aptitude formulas**, or **Interview prep** — and remember, I'm here only for study & practice, never during tests or exams!",
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const activeExam = getActiveExamForUser(session.userId);
  return NextResponse.json({
    available: !activeExam,
    activeExam,
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = askSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid doubt or question." },
        { status: 400 }
      );
    }

    // Strict server-side integrity guard: never allow AI during active tests/exams
    const activeExam = getActiveExamForUser(session.userId);
    if (parsed.data.inActiveTest || activeExam) {
      return NextResponse.json(
        {
          error: activeExam
            ? `ST Guru Ji is locked while your exam "${activeExam.examTitle}" is active. Submit your exam first to re-enable doubt solving.`
            : "ST Guru Ji is disabled during active tests and exams to uphold academic integrity.",
          locked: true,
        },
        { status: 403 }
      );
    }

    const result = generateGuruAnswer(parsed.data.question);
    return NextResponse.json({
      topic: result.topic,
      reply: result.reply,
      answeredAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "ST Guru Ji could not process your request right now." },
      { status: 500 }
    );
  }
}
