import Link from "next/link";
import { ShieldCheck, Eye, Lock, Trash2, UserCheck, Mail, Phone } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <SiteHeader />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            DPDP Act 2023 Aligned · Student Privacy &amp; Exam Governance
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
            Privacy Policy &amp; AI Proctoring Governance
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Effective Date: December 2026 · Operated by{" "}
            <a
              href="https://www.sudhirtutorials.me"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-slate-900 hover:text-blue-600 hover:underline"
            >
              SUDHIR TUTORIALS
            </a>{" "}
            (Ludhiana, Punjab, India)
          </p>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section className="space-y-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                <Eye className="h-4 w-4 text-blue-600" />
                1. What Data Is Collected During Proctored Exams
              </h2>
              <ul className="list-disc space-y-1.5 pl-6 text-slate-600">
                <li>
                  <strong>Academic Profile:</strong> Name, roll number, college,
                  course, batch, email, and exam submissions required for evaluation.
                </li>
                <li>
                  <strong>Local In-Browser AI Monitoring:</strong> Webcam face/gaze
                  detection, background person/phone detection, and human voice
                  clustering run <strong>locally inside your browser</strong>.
                  Continuous raw video and raw audio streams are <strong>not</strong>{" "}
                  uploaded or recorded by default.
                </li>
                <li>
                  <strong>Event Snapshots &amp; Telemetry:</strong> Only timestamped
                  JPEG snapshots and metadata are logged when a specific integrity
                  flag triggers (e.g., multiple persons, phone detected, tab switch,
                  screen-share stop, or multiple human voices).
                </li>
                <li>
                  <strong>Optional Mobile Desk Camera &amp; ID Selfie:</strong>{" "}
                  Captured only when explicitly enabled by the institution for the
                  exam.
                </li>
                <li>
                  <strong>Network &amp; Session Integrity:</strong> Login session ID
                  and IP address used solely to enforce single-device access and
                  detect mid-exam network switches.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-amber-950">
                <UserCheck className="h-4 w-4 text-amber-700" />
                2. Mandatory Human Review of All AI Flags
              </h2>
              <p className="text-amber-900">
                All AI-generated alerts, event flags, and Risk{" "}
                <strong>%</strong> scores on CodeSoch are{" "}
                <strong>strictly advisory</strong>. CodeSoch never makes an
                autonomous final disqualification decision. Every flagged attempt
                must be reviewed and either <strong>Cleared</strong> or{" "}
                <strong>Disqualified</strong> by an authorized human faculty
                member, TPC officer, or exam administrator.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                <Lock className="h-4 w-4 text-emerald-600" />
                3. Explicit Consent &amp; Security Controls
              </h2>
              <p className="text-slate-600">
                Before any proctored exam begins, students must give explicit
                consent to camera, microphone, and screen-share checks. Data access
                is tenant-isolated per college/university using role-based access
                controls (RBAC). Secure Browser kiosk requests are verified via
                signed rolling HMAC-SHA256 tokens.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-950">
                <Trash2 className="h-4 w-4 text-slate-700" />
                4. Data Retention, Deletion &amp; Grievance Redressal
              </h2>
              <ul className="list-disc space-y-1.5 pl-6 text-slate-600">
                <li>
                  Recommended institutional retention window:{" "}
                  <strong>30 days</strong> for flagged event snapshots and{" "}
                  <strong>90 days</strong> for audit logs after result publication
                  (configurable per university Data Processing Agreement).
                </li>
                <li>
                  Students may request correction or deletion of personal data
                  through their college administrator or by emailing our grievance
                  desk below.
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-base font-bold text-slate-950">
                Data Protection &amp; Grievance Contact
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                SUDHIR TUTORIALS · Ludhiana, Punjab, India
              </p>
              <div className="mt-3 flex flex-wrap gap-5 text-xs font-medium text-slate-700">
                <a
                  href="mailto:contact@sudhirtutorials.me"
                  className="inline-flex items-center gap-1.5 hover:text-blue-600"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  contact@sudhirtutorials.me
                </a>
                <a
                  href="tel:+919914287998"
                  className="inline-flex items-center gap-1.5 hover:text-blue-600"
                >
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  +91 99142 87998
                </a>
              </div>
            </section>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-5 text-xs">
            <Link href="/" className="font-semibold text-blue-600 hover:underline">
              ← Back to CodeSoch Home
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
