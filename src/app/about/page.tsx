import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AboutClient } from "@/components/AboutClient";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader activePath="/about" />

      <section className="border-b border-slate-200 bg-[#f8fafc] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
            About Us
          </p>
          <h1 className="mt-2 max-w-3xl text-4xl font-bold tracking-[-0.03em] text-slate-950">
            Built by SUDHIR TUTORIALS for real college classrooms, placements,
            and hiring drives.
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-slate-600">
            CodeSoch brings coding practice, industry mentorship, TPC placement
            preparation, ST Guru Ji doubt solving, and zero-AI proctored
            assessments together inside one dependable platform.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <AboutClient />
      </main>

      <SiteFooter />
    </div>
  );
}
