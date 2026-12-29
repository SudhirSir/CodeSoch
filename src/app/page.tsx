import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  FileCheck2,
  GraduationCap,
  Shield,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getDb } from "@/lib/store";
import { PRACTICE_QUESTIONS } from "@/lib/placement-data";

export default function HomePage() {
  const db = getDb();
  const realCollegeCount = db.colleges.length;
  const realProblemCount = db.problems.length;
  const realQuestionCount = PRACTICE_QUESTIONS.length;
  const realExamCount = db.exams.length;

  const prepModules = [
    {
      name: "Coding & DSA",
      detail: "Browser IDE with live JavaScript VM test-case runner and multi-language Judge0 integration.",
    },
    {
      name: "Quantitative Aptitude",
      detail: "Time & work, probability, percentages, permutations, and speed-distance drills.",
    },
    {
      name: "English & Verbal",
      detail: "Grammar, sentence correction, vocabulary, and logical deduction with explanations.",
    },
    {
      name: "Operating Systems",
      detail: "Deadlocks, scheduling, paging, thrashing, and process vs. thread concurrency.",
    },
    {
      name: "Computer Networks",
      detail: "OSI layers, TCP vs. UDP, DNS resolution, HTTP status codes, and TLS basics.",
    },
    {
      name: "System Design",
      detail: "Load balancing, caching patterns, PgBouncer pooling, queues, and CAP theorem.",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader activePath="/" />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-[#f8fafc]">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left copy */}
            <div className="lg:col-span-6">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                <a
                  href="https://www.sudhirtutorials.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold transition hover:text-blue-600 hover:underline"
                >
                  SUDHIR TUTORIALS
                </a>{" "}
                · Campus Edition
              </div>

              <h1 className="text-4xl font-bold leading-[1.1] tracking-[-0.035em] text-slate-950 sm:text-[50px]">
                Coding practice, placement prep, and proctored assessments.
              </h1>

              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-600">
                Built for colleges, Training &amp; Placement Cells, and hiring
                teams. Run proctored coding exams and corporate online hiring
                assessments, train students with industry mentors, and track
                readiness across DSA, Aptitude, Core CS, and mock interviews.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login?role=STUDENT"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Open Student Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login?role=ADMIN"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Onboard a College
                </Link>
              </div>

              {/* Honest live database counts */}
              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-200 pt-6">
                <div>
                  <div className="text-2xl font-bold tracking-tight text-slate-950">
                    {realCollegeCount}
                  </div>
                  <div className="text-xs text-slate-500">Active college tenants</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tracking-tight text-slate-950">
                    {realProblemCount + realQuestionCount}
                  </div>
                  <div className="text-xs text-slate-500">Live problems &amp; MCQs</div>
                </div>
                <div>
                  <div className="text-2xl font-bold tracking-tight text-slate-950">
                    {realExamCount}
                  </div>
                  <div className="text-xs text-slate-500">Proctored exams live</div>
                </div>
              </div>
            </div>

            {/* Right: Authentic Product Window Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]">
                {/* Window bar */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="ml-2 font-mono text-[11px] text-slate-500">
                      CS-301 · Proctored Exam Arena
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Fullscreen locked
                  </span>
                </div>

                {/* Dark real code surface inside light shell */}
                <div className="bg-[#0d1117] p-5 font-mono text-[12px] leading-6 text-slate-200">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                    <span>two-sum.js</span>
                    <span>JavaScript · Node VM</span>
                  </div>
                  <pre className="overflow-x-auto">
                    <code>
                      <span className="text-sky-300">function</span>{" "}
                      <span className="text-amber-200">solve</span>(nums, target) {"{"}
                      {"\n"}  <span className="text-sky-300">const</span> seen ={" "}
                      <span className="text-sky-300">new</span> Map();
                      {"\n"}  <span className="text-sky-300">for</span> (
                      <span className="text-sky-300">let</span> i = 0; i &lt; nums.length; i++) {"{"}
                      {"\n"}    <span className="text-sky-300">const</span> need = target - nums[i];
                      {"\n"}    <span className="text-sky-300">if</span> (seen.has(need)){" "}
                      <span className="text-sky-300">return</span> [seen.get(need), i];
                      {"\n"}    seen.set(nums[i], i);
                      {"\n"}  {"}"}
                      {"\n"}  <span className="text-sky-300">return</span> [];
                      {"\n"}
                      {"}"}
                    </code>
                  </pre>
                </div>

                {/* Test verdict + integrity bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 font-medium text-emerald-700">
                    <Check className="h-4 w-4" />
                    4 / 4 test cases passed (2 hidden)
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Strikes: 0 / 3 · Tab switches: 0
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TPC Placement Preparation Suite */}
      <section id="platform" className="border-b border-slate-200 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
              Placement Preparation
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-slate-950">
              Everything a college TPC needs in one syllabus.
            </h2>
            <p className="mt-3 text-[15px] text-slate-600">
              Every practice test, coding submission, and mock interview feeds
              directly into each student&apos;s readiness report so coordinators
              know exactly who needs help before campus drives start.
            </p>
          </div>

          <div className="mt-12 grid gap-x-8 gap-y-8 border-t border-slate-200 pt-10 sm:grid-cols-2 lg:grid-cols-3">
            {prepModules.map((mod, idx) => (
              <div key={mod.name}>
                <div className="font-mono text-xs text-slate-400">
                  0{idx + 1}
                </div>
                <h3 className="mt-2 text-base font-semibold text-slate-950">
                  {mod.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {mod.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Expert Mentors & Industry Trainers */}
      <section className="border-b border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
                Human Mentorship ·{" "}
                <a
                  href="https://www.sudhirtutorials.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-blue-300 underline-offset-2 transition hover:text-blue-800"
                >
                  SUDHIR TUTORIALS
                </a>
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-slate-950">
                Expert mentors &amp; industry trainers for your college.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                Software alone isn&apos;t enough to crack placements. Alongside
                CodeSoch,{" "}
                <a
                  href="https://www.sudhirtutorials.me"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-slate-900 underline decoration-slate-300 underline-offset-2 transition hover:text-blue-600"
                >
                  SUDHIR TUTORIALS
                </a>{" "}
                provides experienced
                industry trainers and mentors to colleges for hands-on coaching,
                doubt sessions, resume reviews, and mock interview panels.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/contact?topic=TPC%20Placement%20Partnership"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Partner for Campus Training
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="tel:+919914287998"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Call +91 99142 87998
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              {[
                {
                  title: "On-Campus & Live Bootcamps",
                  desc: "Structured DSA, Full-Stack, Core CS, and Aptitude training delivered directly to your batches.",
                },
                {
                  title: "Industry Trainer Guidance",
                  desc: "Working software engineers mentoring students on real project architecture and coding standards.",
                },
                {
                  title: "1-on-1 Placement Mentoring",
                  desc: "Resume reviews, company-specific preparation sprints, and personalized feedback for weak areas.",
                },
                {
                  title: "Mock Technical & HR Panels",
                  desc: "Real human-led mock interviews complementing our AI Mock Interview simulator and ST Guru Ji.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-[#f8fafc] p-5"
                >
                  <h3 className="text-sm font-semibold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Corporate Hiring Assessments */}
      <section className="border-b border-slate-200 bg-[#f8fafc] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
                For Companies &amp; Recruiters
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-slate-950">
                Reliable online assessments for your hiring process.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                Hiring teams can conduct proctored online screening tests on
                CodeSoch — combining real coding challenges, Aptitude, Verbal,
                OS, Networks, and System Design with automated strike-based
                integrity monitoring and candidate scorecards.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/contact?topic=Company%20%2F%20Corporate%20Hiring%20Assessments"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Schedule Hiring Demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="mailto:contact@sudhirtutorials.me"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  contact@sudhirtutorials.me
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              {[
                {
                  title: "Timed Coding & Screening Rounds",
                  desc: "Combine DSA coding problems with hidden test cases alongside Aptitude, English, and Core CS MCQs.",
                },
                {
                  title: "Zero-AI Proctored Integrity",
                  desc: "ST Guru Ji is strictly locked during assessments, with fullscreen lock, tab-shift logs, and clipboard blocks.",
                },
                {
                  title: "Instant Candidate Scorecards",
                  desc: "View test accuracy, code verdicts, risk scores, and violation logs for every applicant in one table.",
                },
                {
                  title: "Campus & Lateral Drives",
                  desc: "Run synchronized online hiring drives for colleges or remote applicants using the same tenant platform.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <h3 className="text-sm font-semibold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Exam Integrity Section */}
      <section id="integrity" className="border-b border-slate-200 bg-[#f8fafc] py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
              Exam Integrity
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-slate-950">
              Built for strict practical exams.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Every exam session monitors browser-level cheating signals in real
              time and logs timestamped incidents to the faculty monitor. Once a
              student reaches the strike limit, the exam locks and submits
              automatically.
            </p>
            <p className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
              <strong className="text-slate-900">Honest security note:</strong>{" "}
              Standard browsers cannot block OS-level tools like Zoom/AnyDesk
              or a second phone. For high-stakes university finals, pair
              CodeSoch with Safe Exam Browser (SEB) or a dedicated desktop kiosk
              app as documented in{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
                docs/SCALABILITY_ARCHITECTURE.md
              </code>
              .
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[
              {
                title: "Fullscreen Enforcement",
                desc: "Continuous fullscreencheck with immediate lock overlay if the student exits exam mode.",
              },
              {
                title: "Tab & Window Shift Tracking",
                desc: "Logs visibility changes, Alt+Tab focus loss, and away duration per attempt.",
              },
              {
                title: "Clipboard & Shortcut Lock",
                desc: "Blocks copy, cut, paste, right-click, F12, Ctrl+Shift+I/J/C, and Ctrl+U.",
              },
              {
                title: "Extension & Display Checks",
                desc: "Scans for injected extension DOM nodes, blocks in-page screen share, and flags extra monitors.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Shield className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-950">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Portals */}
      <section id="portals" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-slate-950">
            Dedicated portals for every role.
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: GraduationCap,
                role: "Student Portal",
                href: "/login?role=STUDENT",
                cta: "Sign in as student",
                points: [
                  "DSA coding IDE & guided lessons",
                  "Aptitude, Verbal, OS, Networks & System Design tests",
                  "AI Mock Interview simulator with rubric scores",
                  "Personal readiness score & study plan",
                ],
              },
              {
                icon: Users,
                role: "Faculty & TPC",
                href: "/login?role=FACULTY",
                cta: "Sign in as faculty",
                points: [
                  "Publish proctored exams with strike rules",
                  "Live violation feed & force-submit control",
                  "Batch placement readiness matrix (/tpc)",
                  "Identify students needing early coaching",
                ],
              },
              {
                icon: FileCheck2,
                role: "College Admin",
                href: "/login?role=ADMIN",
                cta: "Sign in as admin",
                points: [
                  "Multi-tenant college onboarding & domains",
                  "Seat quotas and SSO configuration flags",
                  "Role-based user provisioning (RBAC)",
                  "Timestamped security audit trail",
                ],
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.role}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div>
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-slate-950">
                      {p.role}
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={p.href}
                    className="mt-6 inline-flex items-center gap-1.5 border-t border-slate-100 pt-4 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                  >
                    {p.cta}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
