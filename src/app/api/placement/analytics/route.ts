import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { buildStudentAIReport } from "@/lib/ai-coach";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();

  // Individual student report
  if (session.role === "STUDENT") {
    const report = buildStudentAIReport({
      userId: session.userId,
      submissions: db.submissions,
      practiceAttempts: db.practiceAttempts,
      interviewSessions: db.interviewSessions,
    });
    return NextResponse.json({ report });
  }

  // TPC / Faculty / Admin batch-level AI analytics
  if (!hasRole(session, ["FACULTY", "COLLEGE_ADMIN", "SUPER_ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const students = db.users.filter(
    (u) =>
      u.role === "STUDENT" &&
      (session.role === "SUPER_ADMIN" || u.collegeId === session.collegeId)
  );

  const studentReports = students.map((st) => ({
    studentId: st.id,
    name: st.name,
    rollNumber: st.rollNumber ?? "—",
    department: st.department ?? "—",
    ...buildStudentAIReport({
      userId: st.id,
      submissions: db.submissions,
      practiceAttempts: db.practiceAttempts,
      interviewSessions: db.interviewSessions,
    }),
  }));

  const avgReadiness =
    studentReports.length === 0
      ? 0
      : Math.round(
          studentReports.reduce((s, r) => s + r.readinessScore, 0) /
            studentReports.length
        );

  return NextResponse.json({
    totalStudents: studentReports.length,
    avgReadiness,
    readyCount: studentReports.filter((r) => r.readinessScore >= 75).length,
    needsSupportCount: studentReports.filter((r) => r.readinessScore < 50).length,
    students: studentReports,
  });
}
