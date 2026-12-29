import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { assertTenantAccess, getSession } from "@/lib/auth";
import { verifyKioskHeaders } from "@/lib/kiosk-auth";
import { getDb, getOrCreateAttempt } from "@/lib/store";
import { ExamArenaClient } from "@/components/ExamArenaClient";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const { id } = await params;
  const db = getDb();
  const exam = db.exams.find((e) => e.id === id);
  if (!exam || !assertTenantAccess(session, exam.collegeId)) {
    notFound();
  }

  const user = db.users.find((u) => u.id === session.userId);
  const attempt = getOrCreateAttempt({
    exam,
    userId: session.userId,
    studentName: session.name,
    rollNumber: user?.rollNumber,
  });

  const problems = db.problems
    .filter((p) => exam.problemIds.includes(p.id))
    .map((p) => ({
      ...p,
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  const violations = db.violations.filter((v) => v.attemptId === attempt.id);
  const reqHeaders = await headers();
  const isSecureBrowserClient = verifyKioskHeaders(reqHeaders);

  const host = reqHeaders.get("host") || "localhost:3000";
  const proto = reqHeaders.get("x-forwarded-proto") || "http";
  const mobileCamUrl =
    exam.requireMobileCam && attempt.mobileCamToken
      ? `${proto}://${host}/proctor/mobile/${attempt.mobileCamToken}`
      : "";
  const mobileQrDataUrl =
    exam.requireMobileCam && mobileCamUrl
      ? await QRCode.toDataURL(mobileCamUrl, { width: 160, margin: 1 }).catch(() => "")
      : "";

  return (
    <ExamArenaClient
      exam={exam}
      problems={problems}
      initialAttempt={attempt}
      initialViolations={violations}
      isSecureBrowserClient={isSecureBrowserClient}
      mobileCamUrl={mobileCamUrl}
      mobileQrDataUrl={mobileQrDataUrl}
    />
  );
}
