import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";

function csvCell(val: unknown): string {
  return `"${String(val ?? "").replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const examId = url.searchParams.get("examId");
  const shortlist = url.searchParams.get("shortlist");
  const db = getDb();

  let rows = (db.oaInvites ?? []).filter(
    (inv) =>
      session.role === "SUPER_ADMIN" || inv.collegeId === session.collegeId
  );
  if (examId && examId !== "ALL") {
    rows = rows.filter((r) => r.examId === examId);
  }
  if (shortlist && shortlist !== "ALL") {
    rows = rows.filter((r) => r.shortlistStatus === shortlist);
  }

  const headers = [
    "Candidate Name",
    "Email",
    "Phone",
    "Assessment Title",
    "Status",
    "Shortlist Decision",
    "Score",
    "Max Score",
    "Percentage",
    "Strikes",
    "Risk Score",
    "Submitted At",
  ];

  const lines = rows.map((inv) => {
    const exam = db.exams.find((e) => e.id === inv.examId);
    const pct =
      inv.maxScore > 0 ? `${Math.round((inv.score / inv.maxScore) * 100)}%` : "0%";
    return [
      inv.candidateName,
      inv.candidateEmail,
      inv.candidatePhone ?? "",
      exam?.title ?? "",
      inv.status,
      inv.shortlistStatus,
      inv.score,
      inv.maxScore,
      pct,
      inv.strikes,
      inv.riskScore,
      inv.submittedAt ?? "",
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = "\uFEFF" + [headers.map(csvCell).join(","), ...lines].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="codesoch-hiring-oa-results-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
