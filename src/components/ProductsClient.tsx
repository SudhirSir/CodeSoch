"use client";

import { useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Code2,
  GraduationCap,
  MessageSquareText,
  Mic,
  Rocket,
  ShieldCheck,
  X,
} from "lucide-react";

export const PRODUCTS_CATALOG = [
  {
    key: "coding-ide",
    name: "Coding Practice IDE",
    tag: "Core Platform",
    icon: Code2,
    desc: "Browser-based editor with line numbers, instant JavaScript VM test-case evaluation, and a Judge0 CE adapter for Python, C++, and Java.",
    points: [
      "Hidden & public test case separation",
      "Problem bank grouped by difficulty and topic",
      "Guided DSA and System Design tracks",
    ],
  },
  {
    key: "proctored-exams",
    name: "Proctored Exam Engine",
    tag: "Assessment Security",
    icon: ShieldCheck,
    desc: "Conduct timed college practical exams with fullscreen lock, tab/window shift detection, clipboard & DevTools blocking, extension scans, and strike-based auto-submit.",
    points: [
      "Live faculty violation telemetry feed",
      "One-click force submit for flagged attempts",
      "Configurable strike policies per exam",
    ],
  },
  {
    key: "tpc-suite",
    name: "TPC Placement Suite",
    tag: "Campus Drives",
    icon: BrainCircuit,
    desc: "Complete placement prep covering Quantitative Aptitude, English & Verbal Ability, Operating Systems, Computer Networks, System Design, and Coding.",
    points: [
      "Server-side grading (no answer keys leaked)",
      "Automatic weak-topic tracking per attempt",
      "Batch readiness matrix for TPC coordinators",
    ],
  },
  {
    key: "st-guru-ji",
    name: "ST Guru Ji (Doubt Solver)",
    tag: "Study Only — Locked in Exams",
    icon: MessageSquareText,
    desc: "SUDHIR TUTORIALS' built-in doubt solver helps students understand DSA patterns, OS/Networks concepts, and debugging tips — strictly unavailable during tests and exams.",
    points: [
      "Enforced server-side lock during active exams",
      "Instant step-by-step concept explanations",
      "Always accessible during practice and learning",
    ],
  },
  {
    key: "ai-interview",
    name: "AI Mock Interview & Analytics",
    tag: "Placement Readiness",
    icon: Mic,
    desc: "Interactive mock interviews for SDE, Backend/Core CS, and HR tracks with structured scoring across Technical Depth, Communication, and Problem Solving.",
    points: [
      "Overall placement readiness score & band",
      "Personalized study action plan per student",
      "TPC visibility into students needing coaching",
    ],
  },
  {
    key: "corporate-hiring",
    name: "Corporate Hiring Assessments",
    tag: "For Companies",
    icon: Building2,
    desc: "Companies can run proctored online screening tests during hiring — mixing Coding, Aptitude, Verbal, OS, Networks, and System Design with candidate scorecards.",
    points: [
      "Zero-AI locked assessment environment",
      "Hidden test-case grading and risk scores",
      "Built for campus and lateral hiring drives",
    ],
  },
  {
    key: "campus-mentorship",
    name: "Campus Mentorship & Training",
    tag: "SUDHIR TUTORIALS",
    icon: GraduationCap,
    desc: "Experienced industry trainers and mentors deployed to colleges for hands-on DSA bootcamps, Core CS workshops, resume reviews, and mock interview panels.",
    points: [
      "On-campus & live online training cohorts",
      "1-on-1 mentoring for weak-area improvement",
      "Human-led technical & HR mock panels",
    ],
  },
  {
    key: "multi-college-rbac",
    name: "Multi-College Admin & RBAC",
    tag: "Enterprise Ready",
    icon: Building2,
    desc: "Onboard multiple colleges with isolated data scopes, institutional email domains, student seat quotas, SSO configuration flags, and timestamped audit trails.",
    points: [
      "4-role hierarchy: Super Admin, College Admin, Faculty, Student",
      "PostgreSQL + Prisma production schema included",
      "Horizontal scaling blueprint for 10,000+ users",
    ],
  },
];

export function ProductsClient() {
  const [modal, setModal] = useState<{
    product: string;
    actionType: "DEPLOY" | "CONTACT";
  } | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [batchSize, setBatchSize] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const openModal = (product: string, actionType: "DEPLOY" | "CONTACT") => {
    setError(null);
    setSuccessId(null);
    setMessage(
      actionType === "DEPLOY"
        ? `We want to deploy ${product} for our campus/organization.`
        : `I would like more details and pricing for ${product}.`
    );
    setModal({ product, actionType });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: modal.product,
          actionType: modal.actionType,
          name,
          email,
          phone,
          organization,
          batchSize,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit request.");
      } else {
        setSuccessId(data.inquiryId);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS_CATALOG.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-slate-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {p.tag}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-950">
                  {p.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {p.desc}
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {p.points.map((pt) => (
                    <li key={pt}>• {pt}</li>
                  ))}
                </ul>
              </div>

              {/* Deploy & Contact buttons on every product */}
              <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => openModal(p.name, "DEPLOY")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  Deploy
                </button>
                <button
                  type="button"
                  onClick={() => openModal(p.name, "CONTACT")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Contact
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Form */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                  {modal.actionType === "DEPLOY"
                    ? "Deploy Request"
                    : "Product Inquiry"}
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-slate-950">
                  {modal.product}
                </h3>
              </div>
              <button
                onClick={() => setModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {successId ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="text-lg font-bold text-slate-950">
                  Request sent to SUDHIR TUTORIALS Admin
                </h4>
                <p className="mt-2 text-xs text-slate-600">
                  Our team received your{" "}
                  <strong>{modal.actionType.toLowerCase()}</strong> request for{" "}
                  <strong>{modal.product}</strong>. Reference ID:{" "}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                    {successId}
                  </code>
                </p>
                <button
                  onClick={() => setModal(null)}
                  className="mt-5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email *
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Phone Number *
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      College / Company *
                    </label>
                    <input
                      required
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g., NIT Delhi / Acme Corp"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Estimated Students / Candidates
                  </label>
                  <input
                    value={batchSize}
                    onChange={(e) => setBatchSize(e.target.value)}
                    placeholder="e.g., 500 students, 2000 applicants"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Requirements / Message *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting
                      ? "Submitting..."
                      : modal.actionType === "DEPLOY"
                      ? "Submit Deploy Request"
                      : "Send Inquiry"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
