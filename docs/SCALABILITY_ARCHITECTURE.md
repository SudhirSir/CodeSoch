# CodeSoch — 10,000+ Concurrent Students Scalability Architecture
*Powered by SUDHIR TUTORIALS*

This document outlines the production architecture for scaling **CodeSoch** to serve **10,000+ concurrent students** across multiple colleges during high-stakes proctored coding exams.

---

## 1. High-Level Topology

```
Students / Faculty / Admins (Web + Optional Desktop Kiosk)
                         │
                         ▼
          Cloudflare / CloudFront (CDN + WAF + DDoS)
                         │
                         ▼
        Global L7 Load Balancer (NGINX / ALB / Envoy)
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
   Next.js App Pods   WebSocket/SSE   Telemetry Ingest
   (Stateless, HPA)   Proctor Gateway   (Fast Go/Node)
         │               │               │
         ├───────────────┴───────────────┤
         ▼                               ▼
   Redis Cluster                   BullMQ / Kafka
   (Sessions, Rate Limit,          (Async Code Runs &
    Exam Timers, Pub/Sub)           Proctor Events)
         │                               │
         ▼                               ▼
   PostgreSQL HA + PgBouncer       Sandboxed Code Execution
   (Multi-tenant, Read Replicas)   Worker Pool (Judge0 / Firecracker)
                                         │
                                         ▼
                                   ClickHouse / TimescaleDB
                                   (Audit & Violation Analytics)
```

---

## 2. Multi-Tenant Isolation & RBAC

Every database record (`User`, `Exam`, `Course`, `AuditLog`) carries a `collegeId` tenant key.

- **Application Layer**: Every API route enforces `requireSession()` → `requireRole()` → `assertTenantAccess(session, targetCollegeId)`.
- **Database Layer (PostgreSQL RLS)**: Enable Row-Level Security policies keyed on `app.current_college_id` for defense-in-depth.
- **Role Hierarchy**:
  - `SUPER_ADMIN` (Sudhir Tutorials): Onboards colleges, manages seat quotas, views global health & telemetry.
  - `COLLEGE_ADMIN`: Manages one college's faculty, students, departments, SSO, and exam policies.
  - `FACULTY`: Creates courses, problems, and proctored exams; monitors live proctoring dashboard and reviews flagged attempts.
  - `STUDENT`: Learns courses, practices coding problems, and takes locked proctored exams.

---

## 3. Code Execution Sandbox (10k+ Scale)

Never execute untrusted student code on the web server process.

1. **Async Submission Queue**: `POST /api/submissions` validates the user & exam window, pushes a job to **BullMQ / Redis** (or Kafka for multi-region), and immediately returns a `jobId`.
2. **Isolated Worker Pool**:
   - **Judge0 CE** or custom **gVisor / Firecracker microVM** runners.
   - Strict limits: `cpus: 0.5`, `memory: 256MB`, `network: none`, read-only rootfs, `pids-limit: 64`, `wall-time: 2s`.
3. **Burst Capacity**:
   - During exam end-times, submission bursts can hit **1,500–3,000 runs/sec**.
   - Auto-scale worker nodes via Kubernetes **KEDA** based on Redis queue depth (`queue_length > 50`).
4. **Result Delivery**: Workers publish verdict updates to Redis Pub/Sub → SSE/WebSocket pushes results to the student browser in `< 400ms` p95.

---

## 4. Database Scaling Strategy (PostgreSQL)

- **Connection Pooling**: **PgBouncer** in `transaction` mode handles 10,000+ concurrent clients with ~100–200 physical DB connections.
- **Read/Write Split**:
  - Primary handles writes (`Submission`, `ExamAttempt`, `AuditLog`).
  - Read replicas serve problem statements, courses, leaderboards, and faculty dashboards.
- **Partitioning**: Partition `ProctorViolation`, `Submission`, and `AuditLog` monthly by `createdAt` or hash by `collegeId`.
- **Caching**: Cache static problem statements, test case metadata (never hidden test cases sent to client!), and course lessons in Redis with 5–15 min TTL.

---

## 5. Anti-Cheat & Proctoring Pipeline

### What Browser-Based Proctoring Can Enforce (Included in CodeSoch MVP)
- **Fullscreen Lock**: Continuous `fullscreenchange` enforcement with immediate exam blur/lock overlay.
- **Tab / Window Shift Tracking**: `visibilitychange` + `window.blur`/`focus` logging with duration away.
- **Clipboard & Shortcut Blocking**: Blocks `copy`, `cut`, `paste`, right-click, `F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`, `PrintScreen` keydown heuristics.
- **DevTools Heuristics**: Outer-vs-inner viewport delta & resize anomaly checks.
- **Extension Injection Detection**: `MutationObserver` watching for injected DOM nodes, `chrome-extension://` stylesheets/scripts, and known extension attributes.
- **Screen-Share & Multi-Monitor Detection**: `window.screen.isExtended` check + `getDisplayMedia` capture hooks & warning.
- **Escalating Strike Policy**: Auto-calculates risk score (`0–100`) and triggers **auto-submit** when `strikes >= maxStrikes`.
- **Batched Telemetry**: Client buffers violations and flushes via `navigator.sendBeacon` / batched POST to avoid hammering API servers.

### Honest Security Limit & Enterprise Kiosk Option
A standard web browser **cannot** completely prevent:
- OS-level screen sharing apps (Zoom/Discord/AnyDesk) running outside the browser tab
- A second physical device (phone/laptop)
- Virtual machines or hardware HDMI capture cards

For **zero-trust university finals**, pair CodeSoch's web portal with:
1. **Safe Exam Browser (SEB)** config or a signed **CodeSoch Electron/Tauri Kiosk App** that blocks OS shortcuts (`Alt+Tab`, `Cmd+Tab`), detects running screen-share processes, and disables virtual displays.
2. **Optional WebRTC Webcam + Screen Proctoring** (LiveKit / mediasoup SFU) for live faculty review & AI gaze/person-detection workers.

---

## 6. Capacity Estimate for 10,000 Concurrent Students

| Resource | Configuration | Estimated Load |
|---|---|---|
| Next.js Web Pods | 12 × (2 vCPU, 4 GB RAM) | ~850 users/pod |
| Redis Cluster | 3 Primary + 3 Replica (`r6g.large`) | ~35k ops/sec |
| PostgreSQL Primary | `db.r6g.2xlarge` (8 vCPU, 64 GB) + 2 Read Replicas | Via PgBouncer |
| Code Execution Workers | 40–120 spot/burstable nodes (autoscaled) | Up to 2,500 runs/min sustained |
| Telemetry Buffer | 4 × lightweight ingest pods → ClickHouse | ~5k events/sec burst |
| Heartbeat Interval | Every 30s per active student | ~333 req/sec steady |

---

## 7. Operational Checklist Before Launch
- [ ] Configure `DATABASE_URL` and `SESSION_SECRET` in secrets manager (Vault / AWS Secrets Manager)
- [ ] Run `npx prisma migrate deploy` and enable PostgreSQL RLS policies
- [ ] Load-test exam start (10,000 virtual users logging in + opening exam within 60 seconds) using **k6**
- [ ] Configure Judge0 / Firecracker runner credentials and verify zero egress from runner containers
- [ ] Enable Cloudflare WAF rate limits on `/api/auth/*` and `/api/submissions`
