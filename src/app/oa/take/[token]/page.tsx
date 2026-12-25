import { notFound } from "next/navigation";
import { getDb } from "@/lib/store";
import { OaTakeClient } from "@/components/OaTakeClient";

export default async function OaTakePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = getDb();
  const invite = (db.oaInvites ?? []).find((i) => i.token === token);
  if (!invite) notFound();

  const exam = db.exams.find((e) => e.id === invite.examId);
  if (!exam) notFound();

  const college = db.colleges.find((c) => c.id === invite.collegeId);
  const problems = db.problems
    .filter((p) => exam.problemIds.includes(p.id))
    .map((p) => ({
      ...p,
      testCases: p.testCases.filter((tc) => !tc.isHidden),
      hiddenCount: p.testCases.filter((tc) => tc.isHidden).length,
    }));

  return (
    <OaTakeClient
      token={token}
      initialInvite={invite}
      exam={exam}
      problems={problems}
      companyName={college?.name ?? "Hiring Company"}
    />
  );
}
