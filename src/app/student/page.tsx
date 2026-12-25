import { redirect } from "next/navigation";
import { getSession, hasModule } from "@/lib/auth";

export default async function StudentRouterPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const hasAcademic = hasModule(session, "ACADEMIC");
  const hasTpc = hasModule(session, "TPC");

  if (session.activePortal === "TPC" && hasTpc) {
    redirect("/student/tpc");
  }
  if (session.activePortal === "ACADEMIC" && hasAcademic) {
    redirect("/student/academic");
  }
  if (hasAcademic && hasTpc) {
    redirect("/select-portal");
  }
  if (hasTpc) {
    redirect("/student/tpc");
  }
  redirect("/student/academic");
}
