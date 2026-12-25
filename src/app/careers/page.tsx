import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const OPEN_ROLES = [
  {
    title: "Full-Stack Engineer (Next.js / PostgreSQL)",
    team: "Platform",
    location: "New Delhi / Remote (India)",
    type: "Full-time",
    summary:
      "Build low-latency student portals, multi-tenant RBAC APIs, and faculty proctoring monitors.",
  },
  {
    title: "Systems & Sandbox Engineer",
    team: "Code Execution",
    location: "New Delhi / Hybrid",
    type: "Full-time",
    summary:
      "Scale isolated Docker / Firecracker / Judge0 execution workers for high-concurrency exam bursts.",
  },
  {
    title: "DSA & Placement Content Lead",
    team: "Curriculum (SUDHIR TUTORIALS)",
    location: "Noida / Remote (India)",
    type: "Full-time",
    summary:
      "Design curated coding problems, aptitude drills, Core CS test banks, and ST Guru Ji mentorship guides.",
  },
  {
    title: "Campus Partnerships Manager (TPC)",
    team: "Growth",
    location: "Pan-India",
    type: "Full-time",
    summary:
      "Partner with engineering college HODs and Training & Placement Cells to onboard CodeSoch across campuses.",
  },
];

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader activePath="/careers" />

      <section className="border-b border-slate-200 bg-[#f8fafc] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
            Careers
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-[-0.03em] text-slate-950">
            Build dependable education software for Indian colleges.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
            We are a focused team at SUDHIR TUTORIALS building practical tools
            that thousands of students rely on every semester.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="mb-6 text-lg font-bold text-slate-950">
          Open Positions ({OPEN_ROLES.length})
        </h2>
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {OPEN_ROLES.map((role) => (
            <div
              key={role.title}
              className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-blue-600">
                    {role.team}
                  </span>
                  <span>·</span>
                  <span>{role.type}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {role.location}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-bold text-slate-950">
                  {role.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600">{role.summary}</p>
              </div>
              <Link
                href={`/contact?topic=Careers&role=${encodeURIComponent(role.title)}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Apply
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
