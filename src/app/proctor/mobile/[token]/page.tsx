import { notFound } from "next/navigation";
import { getDb } from "@/lib/store";
import { MobileCamClient } from "@/components/MobileCamClient";

export default async function MobileProctorPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = getDb();
  const attempt = db.attempts.find((a) => a.mobileCamToken === token);
  if (!attempt) notFound();

  const exam = db.exams.find((e) => e.id === attempt.examId);
  return (
    <MobileCamClient
      token={token}
      studentName={attempt.studentName}
      examTitle={exam?.title ?? "CodeSoch Proctored Exam"}
    />
  );
}
