"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";

const AUDIENCES = [
  {
    id: "students",
    label: "Students",
    icon: GraduationCap,
    headline: "One focused workspace from first loop to final offer.",
    desc: "Stop jumping across five disconnected websites. Learn DSA and Core CS, solve problems inside the browser IDE, clear doubts with ST Guru Ji, and practice mock interviews before campus drives begin.",
    points: [
      "Coding IDE with live JavaScript VM test-case runner",
      "Aptitude, English/Verbal, OS, Networks & System Design tests",
      "ST Guru Ji doubt solver during study (strictly locked in exams)",
      "AI Mock Interview rubric & personal readiness action plan",
    ],
  },
  {
    id: "faculty",
    label: "Faculty & Labs",
    icon: Users,
    headline: "Run credible practical exams without lab chaos.",
    desc: "Publish timed coding assessments with custom strike policies, watch live candidate integrity telemetry, and finalize grades with timestamped violation logs instead of manual invigilation guesses.",
    points: [
      "Fullscreen lock & blur-overlay enforcement",
      "Tab shift, window focus & clipboard shortcut blocking",
      "Extension DOM scans & secondary monitor checks",
      "One-click force submit for flagged attempts",
    ],
  },
  {
    id: "tpc",
    label: "College TPC",
    icon: ShieldCheck,
    headline: "Know exactly which students are placement-ready.",
    desc: "Combine automated skill tracking across every placement subject with human industry mentors from SUDHIR TUTORIALS to lift shortlisting and final conversion rates.",
    points: [
      "Batch-wide placement readiness matrix (/tpc)",
      "Early flagging of students scoring below 50%",
      "On-campus & live industry trainer bootcamps",
      "Human-led technical & HR mock interview panels",
    ],
  },
  {
    id: "companies",
    label: "Hiring Companies",
    icon: Building2,
    headline: "Consistent online screening for campus & lateral hiring.",
    desc: "Screen applicants fairly using proctored tests that combine coding problems with hidden test cases, Aptitude, Verbal, and Core CS MCQs — with clean scorecards for every candidate.",
    points: [
      "Zero-AI locked assessment environment",
      "Automated code verdicts & risk scoring",
      "Unified campus drive and remote screening flow",
      "Direct onboarding support from SUDHIR TUTORIALS",
    ],
  },
];

const FAQS = [
  {
    q: "Can students use ST Guru Ji during tests or exams?",
    a: "No. ST Guru Ji is strictly locked during tests and proctored exams. The floating widget does not render on exam routes, /student/guru shows an exam-lock banner, and the server API (/api/guru) returns 403 Forbidden if an attempt is active.",
  },
  {
    q: "Can colleges also book human mentors and industry trainers?",
    a: "Yes. Alongside the CodeSoch platform, SUDHIR TUTORIALS deploys experienced industry trainers and mentors for DSA bootcamps, Core CS workshops, resume reviews, and mock interview panels.",
  },
  {
    q: "How fast can a college or company deploy CodeSoch?",
    a: "Submit a Deploy request from the Products page or Contact Us. It lands straight in the Admin Portal CRM where our team provisions your college tenant, domain, seat quota, and RBAC accounts.",
  },
  {
    q: "Can browsers completely block OS-level screen sharing apps?",
    a: "No standard web browser can block external OS apps like Zoom/AnyDesk or a second phone. We block in-page capture, monitor tab/focus shifts, extensions, and extra displays — and recommend pairing with Safe Exam Browser (SEB) or a kiosk app for high-stakes finals.",
  },
];

export function AboutClient() {
  const [activeId, setActiveId] = useState("students");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const current = AUDIENCES.find((a) => a.id === activeId) ?? AUDIENCES[0];
  const Icon = current.icon;

  return (
    <div className="space-y-16">
      {/* Interactive Audience Tabs */}
      <section>
        <div className="mb-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
            Who We Serve
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Designed around every stakeholder in campus hiring.
          </h2>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {AUDIENCES.map((a) => {
            const TabIcon = a.icon;
            const active = a.id === activeId;
            return (
              <button
                key={a.id}
                onClick={() => setActiveId(a.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                {a.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid items-start gap-8 rounded-2xl border border-slate-200 bg-white p-7 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-950">
              {current.headline}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {current.desc}
            </p>
          </div>
          <ul className="space-y-3 lg:col-span-6 lg:border-l lg:border-slate-100 lg:pl-8">
            {current.points.map((pt) => (
              <li
                key={pt}
                className="flex items-start gap-2.5 text-sm text-slate-700"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4-Step Structured Workflow */}
      <section className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
          How It Works
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
          From onboarding to placement drives in four steps.
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Onboard Tenant",
              desc: "We provision your college or company workspace with domain-scoped RBAC and seat quotas.",
            },
            {
              step: "02",
              title: "Train & Mentor",
              desc: "Students learn with guided tracks, ST Guru Ji doubts, and SUDHIR TUTORIALS industry trainers.",
            },
            {
              step: "03",
              title: "Assess Strictly",
              desc: "Conduct locked, zero-AI coding and MCQ exams with real-time proctoring logs.",
            },
            {
              step: "04",
              title: "Analyze & Place",
              desc: "TPCs and recruiters act on readiness scores, mock interviews, and verified verdicts.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="font-mono text-xs font-bold text-blue-600">
                {item.step}
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-950">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Principles */}
      <section>
        <h2 className="text-2xl font-bold tracking-tight text-slate-950">
          Principles we build by
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {[
            {
              title: "Help during learning. Zero AI during exams.",
              desc: "ST Guru Ji accelerates understanding during practice, while server-side locks keep tests and practical grades credible.",
            },
            {
              title: "Software paired with real mentorship.",
              desc: "CodeSoch combines structured tools with experienced industry trainers from SUDHIR TUTORIALS who know what recruiters expect.",
            },
            {
              title: "Honest about security limits.",
              desc: "We state clearly what browser-level proctoring can enforce and document when to pair with Safe Exam Browser or a kiosk app.",
            },
            {
              title: "Multi-tenant isolation by default.",
              desc: "Every college and hiring team operates inside its own scoped RBAC tenant with timestamped audit logs.",
            },
          ].map((p) => (
            <div
              key={p.title}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <h3 className="text-base font-bold text-slate-950">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {p.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
          Frequently Asked Questions
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
          Common questions from colleges &amp; recruiters
        </h2>
        <div className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-900 p-8 text-white sm:flex-row sm:items-center">
        <div>
          <h3 className="text-xl font-bold">
            Want to see CodeSoch live for your campus or hiring team?
          </h3>
          <p className="mt-1 text-sm text-slate-300">
            Reach out to SUDHIR TUTORIALS in Ludhiana, Punjab or explore every
            product module.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            View Products
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Contact Us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
