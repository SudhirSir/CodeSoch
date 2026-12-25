import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const examFilter = url.searchParams.get("examId");
  const db = getDb();

  let attempts =
    session.role === "SUPER_ADMIN"
      ? db.attempts
      : db.attempts.filter((a) => a.collegeId === session.collegeId);

  if (examFilter && examFilter !== "ALL") {
    attempts = attempts.filter((a) => a.examId === examFilter);
  }

  const headers = [
    "Student Name",
    "Roll Number",
    "Father Name",
    "Email",
    "Phone",
    "College",
    "Course",
    "Branch / Dept",
    "Batch",
    "Exam Title",
    "Course Code",
    "Status",
    "Score",
    "Max Score",
    "Percentage",
    "Strikes",
    "Risk Score",
    "Submitted At",
  ];

  const rows = attempts.map((a) => {
    const user = db.users.find((u) => u.id === a.userId);
    const exam = db.exams.find((e) => e.id === a.examId);
    const college = db.colleges.find((c) => c.id === a.collegeId);
    const pct =
      a.maxScore > 0 ? `${Math.round((a.score / a.maxScore) * 100)}%` : "0%";
    return [
      a.studentName,
      user?.rollNumber ?? a.rollNumber ?? "",
      user?.fatherName ?? "",
      user?.email ?? "",
      user?.phone ?? "",
      college?.name ?? "",
      user?.course ?? "",
      user?.department ?? "",
      user?.batch ?? "",
      exam?.title ?? "",
      exam?.courseCode ?? "",
      a.status,
      a.score,
      a.maxScore,
      pct,
      a.strikes,
      a.riskScore,
      a.submittedAt ?? a.startedAt,
    ]
      .map(csvCell)
      .join(",");
  });

  // UTF-8 BOM ensures Excel opens names/symbols cleanly
  const csv = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="codesoch-results-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
