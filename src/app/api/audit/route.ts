import { NextResponse } from "next/server";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";

export async function GET() {
  const session = await getSession();
  if (
    !session ||
    !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const logs =
    session.role === "SUPER_ADMIN"
      ? db.auditLogs
      : db.auditLogs.filter((l) => l.collegeId === session.collegeId);

  return NextResponse.json({ logs: logs.slice(0, 50) });
}
