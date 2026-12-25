export interface ProductCatalogItem {
  key: string;
  name: string;
  tag: string;
  desc: string;
  points: string[];
}

export const PRODUCT_CATALOG_META: ProductCatalogItem[] = [
  {
    key: "coding-ide",
    name: "Coding Practice IDE",
    tag: "Core Platform",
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
    desc: "Onboard multiple colleges with isolated data scopes, institutional email domains, student seat quotas, SSO configuration flags, and timestamped audit trails.",
    points: [
      "4-role hierarchy: Super Admin, College Admin, Faculty, Student",
      "PostgreSQL + Prisma production schema included",
      "Horizontal scaling blueprint for 10,000+ users",
    ],
  },
];
