# CodeSoch — Powered by SUDHIR TUTORIALS

A multi-college coding practice, guided learning, and **anti-cheat proctored examination** platform architected for **10,000+ concurrent students**.

## Features Included in This MVP
- **Multi-College (Multi-Tenant) Onboarding & RBAC**: Strict tenant isolation across `SUPER_ADMIN`, `COLLEGE_ADMIN`, `FACULTY`, and `STUDENT` roles.
- **Role-Based Portals**:
  - **Student Portal (`/student`)**: Dashboard, learning tracks (`/student/learn`), coding practice IDE (`/student/practice`) with live JavaScript VM test-case runner (and Judge0 adapter for Python/C++/Java), and locked proctored exam arena (`/student/exams/[id]`).
  - **Faculty Portal (`/faculty`)**: Create timed exams with custom anti-cheat rules & strike limits, monitor live candidate integrity scores, inspect violation feeds, and force-submit flagged attempts.
  - **Admin Portal (`/admin`)**: Onboard new college tenants, configure student seat quotas/SSO, provision RBAC user accounts, and inspect security audit logs.
- **Multi-Layer Anti-Cheat Engine**:
  - Fullscreen lock & blur-overlay enforcement
  - Tab switch & window shift (`Alt+Tab`) detection with away-duration logging
  - Clipboard (`copy`/`cut`/`paste`), right-click, and DevTools shortcut blocking (`F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`)
  - Browser extension injection heuristics (`MutationObserver` + DOM/resource scan)
  - Screen-share (`getDisplayMedia` interception + `PrintScreen`) & multi-monitor (`screen.isExtended`) detection
  - Escalating strike policy with automatic exam submission when `strikes >= maxStrikes`
- **Production PostgreSQL Schema**: Complete multi-tenant schema at [`prisma/schema.prisma`](prisma/schema.prisma).
- **10k+ Scalability Blueprint**: Full architecture document at [`docs/SCALABILITY_ARCHITECTURE.md`](docs/SCALABILITY_ARCHITECTURE.md).

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> Note: Out of the box, the MVP persists data locally to `.codesoch-data.json` so you can explore every portal immediately without configuring PostgreSQL. Copy `.env.example` to `.env.local` and set `DATABASE_URL` when connecting PostgreSQL/Prisma in production.

## Pre-Seeded Demo Accounts
Password for all demo accounts: **`CodeSoch@2026`**

| Role | Email | College |
|---|---|---|
| Super Admin | `admin@sudhirtutorials.in` | Sudhir Tutorials (Global) |
| College Admin | `dean@nit-delhi.edu` | NIT Delhi |
| Faculty | `prof.sharma@nit-delhi.edu` | NIT Delhi |
| Student | `aarav.verma@nit-delhi.edu` | NIT Delhi |
