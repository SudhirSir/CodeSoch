import { redirect } from "next/navigation";
import { getSession, hasRole } from "@/lib/auth";
import { getDb, toPublicUser } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { AdminClient } from "@/components/AdminClient";
import { PRODUCT_CATALOG_META } from "@/lib/products-catalog";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=ADMIN");
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    redirect(session.role === "FACULTY" ? "/faculty" : "/student");
  }

  const db = getDb();
  const isSuper = session.role === "SUPER_ADMIN";
  const colleges = isSuper
    ? db.colleges
    : db.colleges.filter((c) => c.id === session.collegeId);
  const users = (
    isSuper ? db.users : db.users.filter((u) => u.collegeId === session.collegeId)
  ).map((u) => toPublicUser(u, db.colleges));
  const logs = isSuper
    ? db.auditLogs
    : db.auditLogs.filter((l) => l.collegeId === session.collegeId);
  const inquiries = db.inquiries ?? [];
  const exams = isSuper
    ? db.exams
    : db.exams.filter((e) => e.collegeId === session.collegeId);
  const attempts = isSuper
    ? db.attempts
    : db.attempts.filter((a) => a.collegeId === session.collegeId);
  const violations = isSuper
    ? db.violations
    : db.violations.filter((v) =>
        exams.some((e) => e.id === v.examId)
      );
  const problems = db.problems.map((p) => ({
    id: p.id,
    title: p.title,
    difficulty: p.difficulty,
    category: p.category,
  }));
  const customQuestions = db.customQuestions ?? [];

  const productStats = PRODUCT_CATALOG_META.map((p) => ({
    name: p.name,
    tag: p.tag,
    activeCount: colleges.length,
    inquiryCount: inquiries.filter((i) => i.product === p.name).length,
  }));

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <AdminClient
          currentUserId={session.userId}
          role={session.role}
          assignedCollegeId={session.collegeId}
          initialColleges={colleges}
          initialUsers={users}
          initialLogs={logs.slice(0, 50)}
          initialInquiries={inquiries}
          initialExams={exams}
          initialAttempts={attempts}
          initialViolations={violations}
          initialProblems={problems}
          initialCustomQuestions={customQuestions}
          productStats={productStats}
        />
      </main>
    </div>
  );
}
