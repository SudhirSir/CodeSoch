import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession, hasRole } from "@/lib/auth";
import { getDb } from "@/lib/store";
import { PortalNav } from "@/components/PortalNav";
import { CourseBuilderClient } from "@/components/CourseBuilderClient";
import { CppUnitLockAdmin } from "@/components/CppUnitLockAdmin";

export default async function AdminCoursesPage() {
  const session = await getSession();
  if (!session) redirect("/login?role=ADMIN");
  if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    redirect("/student");
  }

  const db = getDb();
  const isSuper = session.role === "SUPER_ADMIN";
  const colleges = isSuper
    ? db.colleges
    : db.colleges.filter((c) => c.id === session.collegeId);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <PortalNav
        userName={session.name}
        role={session.role}
        collegeName={session.collegeName}
        enabledModules={session.enabledModules}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link
          href="/admin"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Portal
        </Link>
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Curriculum &amp; Assignment
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            Course Builder &amp; College Assignment
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create courses with study material and assign them to specific
            colleges or TPC batches — students only see courses assigned to
            their campus.
          </p>
        </div>
        <CppUnitLockAdmin
          initialSettings={
            db.cppSettings ?? {
              sequentialLock: true,
              adminUnlockedUnits: [1],
              adminLockedUnits: [],
            }
          }
        />
        <CourseBuilderClient
          initialCourses={db.courses}
          colleges={colleges}
          isSuper={isSuper}
        />
      </main>
    </div>
  );
}
