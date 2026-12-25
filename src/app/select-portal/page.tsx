import { redirect } from "next/navigation";
import { getSession, hasModule } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { PortalPickerClient } from "@/components/PortalPickerClient";

export default async function SelectPortalPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=STUDENT");

  const hasAcademic = hasModule(session, "ACADEMIC");
  const hasTpc = hasModule(session, "TPC");

  if (session.role !== "STUDENT") {
    redirect(session.role === "FACULTY" ? "/faculty" : "/admin");
  }
  if (hasAcademic && !hasTpc) redirect("/student/academic");
  if (hasTpc && !hasAcademic) redirect("/student/tpc");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f8fafc] px-4 py-12">
      <div className="mb-8">
        <BrandLogo variant="light" />
      </div>
      <PortalPickerClient
        userName={session.name}
        collegeName={session.collegeName}
      />
    </main>
  );
}
