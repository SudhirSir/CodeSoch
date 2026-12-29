/**
 * Cross-Student Code Plagiarism Engine (Token N-Gram Jaccard Similarity)
 * Strips comments & whitespace, normalizes tokens, and compares 4-gram
 * shingles across all attempts of the same exam/problem.
 */

export interface PlagiarismMatch {
  attemptId: string;
  studentName: string;
  rollNumber?: string;
  similarityPct: number;
  problemId: string;
}

function tokenizeCode(source: string): string[] {
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/#.*$/gm, " ")
    .replace(/["'`][^"'`]*["'`]/g, "STR")
    .toLowerCase();

  return cleaned
    .match(/[a-z_][a-z0-9_]*|\d+|[{}()[\];,.+\-*/=<>!&|]+/g)
    ?.map((t) => {
      if (/^\d+$/.test(t)) return "NUM";
      return t;
    }) ?? [];
}

function buildShingles(tokens: string[], k = 4): Set<string> {
  const set = new Set<string>();
  if (tokens.length < k) {
    if (tokens.length > 0) set.add(tokens.join(" "));
    return set;
  }
  for (let i = 0; i <= tokens.length - k; i++) {
    set.add(tokens.slice(i, i + k).join(" "));
  }
  return set;
}

export function computeCodeSimilarityPct(a: string, b: string): number {
  const sa = buildShingles(tokenizeCode(a));
  const sb = buildShingles(tokenizeCode(b));
  if (sa.size === 0 || sb.size === 0) return 0;

  let intersect = 0;
  for (const s of sa) {
    if (sb.has(s)) intersect++;
  }
  const union = sa.size + sb.size - intersect;
  return union > 0 ? Math.round((intersect / union) * 100) : 0;
}

export function findHighestPlagiarismMatches(input: {
  targetAttemptId: string;
  targetAnswers: Record<string, { code: string }>;
  peerAttempts: Array<{
    id: string;
    studentName: string;
    rollNumber?: string;
    answers: Record<string, { code: string }>;
  }>;
}): PlagiarismMatch[] {
  const matches: PlagiarismMatch[] = [];

  for (const peer of input.peerAttempts) {
    if (peer.id === input.targetAttemptId) continue;
    let bestPct = 0;
    let bestProblemId = "";
    for (const [probId, ans] of Object.entries(input.targetAnswers)) {
      const peerAns = peer.answers?.[probId];
      if (!ans?.code || !peerAns?.code) continue;
      if (ans.code.trim().length < 25 || peerAns.code.trim().length < 25) continue;
      const pct = computeCodeSimilarityPct(ans.code, peerAns.code);
      if (pct > bestPct) {
        bestPct = pct;
        bestProblemId = probId;
      }
    }
    if (bestPct >= 35) {
      matches.push({
        attemptId: peer.id,
        studentName: peer.studentName,
        rollNumber: peer.rollNumber,
        similarityPct: bestPct,
        problemId: bestProblemId,
      });
    }
  }

  return matches.sort((a, b) => b.similarityPct - a.similarityPct).slice(0, 5);
}
