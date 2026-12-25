<div align="center">

# CodeSoch — by SUDHIR TUTORIALS

**Multi-Tenant Coding Practice, Academic Courses, Placement Prep & Proctored Assessment Platform**

Built for colleges, Training & Placement Cells (TPC), and hiring teams — with separate Academic, TPC, and Corporate OA workspaces, a multi-language online compiler, fullscreen 50/50 coding IDEs, AI mock interviews, and exam integrity monitoring.

![Next.js](https://img.shields.io/badge/Next.js-15.1.6-000000?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-Schema_Ready-2D3748?logo=prisma&logoColor=white)
![Status](https://img.shields.io/badge/Status-Active_MVP-16A34A)

</div>

---

## Key Highlights

- **Strict Multi-Tenant Portal Separation (`ACADEMIC` | `TPC` | `CORPORATE_OA`)**
  - Colleges subscribing to Academic get coding courses, compiler, exams, and notes.
  - Colleges subscribing to TPC get placement prep, SDE sheet, AI mock interviews, and readiness analytics.
  - Students belonging to a college with **both** modules choose their workspace at `/select-portal` immediately after login (and can switch anytime).
  - Companies get a dedicated Online Assessment (OA) hiring console with unique candidate links (`/oa/take/[token]`).
- **6-Unit C++ OOP Academic Course (`/student/cpp`)**
  - Detailed unit notes with complete runnable examples and expected outputs across all 6 units.
  - **30 coding exercises** (5 per unit) in a **true fullscreen 50/50 split IDE** (question on the left, C++ compiler & console output on the right) with copy/paste/cut/right-click disabled.
  - **60 MCQs** (10 per unit) with explanations.
  - Sequential unit unlocking (all coding tasks saved + quiz submitted required) plus Admin Lock/Unlock overrides (`/admin/courses`).
- **SDE Placement Sheet & Fullscreen IDE (`/student/practice` & `/student/tpc`)**
  - Curated **28-problem DSA sheet** with topic, difficulty, status, and search filters.
  - Click any problem from either the TPC portal or `/student/practice` to launch it directly in **fullscreen 50/50 split mode** with test-case evaluation.
- **Multi-Language Online Compiler (`/student/compiler`)**
  - Supports **C++**, **C**, **Java**, **Python**, **JavaScript**, **TypeScript**, **Go**, **C#**, and **Scala**.
  - JavaScript executes inside a hardened local Node.js `vm.Context`; other languages run via the Wandbox compile API.
- **ST Guru Ji Doubt Solver (`/student/guru`)**
  - Floating study assistant available across learning workspaces.
  - **Strictly locked on both client and server (`403 Forbidden`) during active tests and exams.**
- **TPC Placement Prep & AI Analytics**
  - Practice tests (`/student/prep`) covering Aptitude, English/Verbal, OS, Computer Networks, and System Design.
  - AI Mock Interview simulator (`/student/interview`) with rubric-based feedback.
  - Individual AI readiness report & action plan (`/student/analytics`) + batch TPC matrix (`/tpc`).
- **Super Admin, College Admin & Faculty Controls**
  - Full Student & Faculty profile management (edit, suspend/activate, password reset, delete).
  - College-wise global filters, custom MCQ / Coding Problem / Exam builders, Course Builder, and Lead/Inquiry CRM (`/admin`).
  - Export exam results as **Excel-compatible CSV (UTF-8 BOM)** (`/api/results/export`) and printable **PDF reports** (`/admin/results`).
- **Corporate Hiring OA Portal (`/oa`)**
  - Schedule hiring assessments, configure coding problems, generate unique zero-login candidate invite links (`/oa/take/[token]`), shortlist/pending/reject candidates, and export CSV (`/api/oa/export`).
- **Exam Integrity & Proctoring (`ProctorGuard.tsx`)**
  - Fullscreen lock, tab-switch / window-blur detection, away-duration tracking, clipboard/context-menu/DevTools blocking, screen-share interception heuristics, and escalating strike auto-submission.
  - *Honest note:* Browser-based proctoring deters casual cheating, but cannot prevent OS-level tools (Zoom/AnyDesk) or secondary devices. For ultra-high-stakes exams, pair with a native kiosk browser (e.g., Safe Exam Browser) and live webcam/audio proctoring.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS, `lucide-react` |
| Auth & Security | `scrypt` password hashing (`timingSafeEqual`), HMAC-SHA256 signed `HttpOnly` cookies, Zod validation, CSP & security headers, sliding-window rate limiting |
| Data Store (MVP) | Local JSON persistence (`.codesoch-data.json`, auto-seeded on first run) |
| Production DB Schema | PostgreSQL schema ready at [`prisma/schema.prisma`](prisma/schema.prisma) |
| Code Execution | Hardened Node `vm.Context` (JavaScript) + Wandbox API (C/C++/Java/Python/TS/Go/C#/Scala) |

---

## Project Structure

```text
├── docs/
│   └── SCALABILITY_ARCHITECTURE.md   # 10k+ concurrent scaling blueprint
├── prisma/
│   └── schema.prisma                 # Multi-tenant PostgreSQL schema
├── src/
│   ├── app/
│   │   ├── (public pages)            # /, /products, /about, /careers, /contact
│   │   ├── admin/                    # Super Admin / College Admin console, courses, results
│   │   ├── faculty/                  # Faculty exam creation & live proctor monitor
│   │   ├── tpc/                      # Training & Placement Cell batch matrix
│   │   ├── oa/                       # Corporate OA console & /oa/take/[token]
│   │   ├── student/                  # academic, tpc, cpp, practice, compiler, prep, interview, analytics, guru, exams/[id]
│   │   └── api/                      # Auth, exams, proctoring, compiler, submissions, courses, OA, exports, inquiries
│   ├── components/                   # Reusable UI, editors, fullscreen IDEs, ProctorGuard, SiteHeader/Footer
│   └── lib/                          # auth, store, rate-limit, ai-coach, sde-sheet, cpp-units-*, placement-data
├── .env.example
└── next.config.mjs                   # Security headers & CSP configuration
```

---

## Getting Started

### Prerequisites
- Node.js **18+** (recommended **20+**)
- npm

### Installation & Local Run

```bash
# 1. Clone the repository
git clone https://github.com/SudhirSir/CodeSoch.git
cd CodeSoch

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables
cp .env.example .env.local

# 4. Run development server
npm run dev
```

For production builds:

```bash
npm run build
npm run start
```

Open **[http://localhost:3000](http://localhost:3000)**.

> **Data note:** Out of the box, the app automatically creates and seeds `.codesoch-data.json` locally so you can test every portal without setting up PostgreSQL first. This file is ignored by Git.

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure as needed for production:

| Variable | Description |
|---|---|
| `SESSION_SECRET` | **Required in production.** Strong random string (32+ bytes) used to sign session cookies. If omitted, an ephemeral CSPRNG key is generated per process. |
| `FORCE_SECURE_COOKIE` | Set to `true` behind HTTPS in production to enable `Secure` cookies and HSTS headers. Leave unset for local HTTP `localhost`. |
| `DATABASE_URL` | PostgreSQL connection string when migrating from `.codesoch-data.json` to Prisma. |

---

## Pre-Seeded Demo Accounts

Password for all demo accounts: **`CodeSoch@2026`**

| Role | Name | Email | Scope / Portal |
|---|---|---|---|
| **Super Admin** | Sudhir Singh | `admin@sudhirtutorials.in` | Global (`SUDHIR TUTORIALS`) → `/admin` |
| **College Admin** | Dr. Meera Nair | `dean@nit-delhi.edu` | NIT Delhi → `/admin` |
| **Faculty & TPC** | Prof. Rajesh Sharma | `prof.sharma@nit-delhi.edu` | NIT Delhi → `/faculty`, `/tpc` |
| **Student (Both)** | Aarav Verma | `aarav.verma@nit-delhi.edu` | NIT Delhi → `/select-portal` → Academic / TPC |
| **Student (TPC Only)** | Priya Patel | `priya.patel@dtu.ac.in` | DTU → `/student/tpc` |
| **Student (Academic Only)** | Kabir Sharma | `kabir.sharma@sudhiracademy.in` | Sudhir Academy → `/student/academic` |
| **Company HR (OA)** | Neha Kapoor | `hr@techsprint.io` | TechSprint → `/oa` |

---

## Security & 10k+ Production Readiness

This repository is an active, hardened MVP. Before running **10,000+ concurrent live exams** on the public internet:

1. **Database:** Migrate from `.codesoch-data.json` to **PostgreSQL + PgBouncer** using [`prisma/schema.prisma`](prisma/schema.prisma).
2. **Rate Limiting & Caching:** Replace the in-memory sliding-window limiter (`src/lib/rate-limit.ts`) with **Redis**.
3. **Code Execution Sandbox:** Route all untrusted user code (including JavaScript) to isolated **Docker / Judge0 / gVisor** workers behind a queue (BullMQ/Kafka) instead of running JS in Node `vm.Context` or calling public Wandbox APIs.
4. **TLS & Secrets:** Configure HTTPS, `FORCE_SECURE_COOKIE=true`, and a persistent `SESSION_SECRET`.
5. **Load Testing & Audit:** Run `k6`/Locust load tests and a formal VAPT review before high-stakes campus drives.

See [`docs/SCALABILITY_ARCHITECTURE.md`](docs/SCALABILITY_ARCHITECTURE.md) for the full architecture blueprint.

---

## Contact & Ownership

**CodeSoch** is built and maintained by **SUDHIR TUTORIALS** (Founder & Super Admin: **Sudhir Singh**).

- **Email:** [contact@sudhirtutorials.me](mailto:contact@sudhirtutorials.me)
- **Phone:** +91 99142 87998
- **Location:** Ludhiana, Punjab, India
- **Social:** `@sudhir_tutorials` (Instagram, YouTube, LinkedIn, X)

See [`LICENSE`](LICENSE) for copyright and usage terms.
