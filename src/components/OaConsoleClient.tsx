"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  Link2,
  ShieldCheck,
  Users,
} from "lucide-react";
import type {
  Difficulty,
  ExamConfig,
  OaInvite,
  ShortlistStatus,
} from "@/lib/types";

interface OaProblemRow {
  id: string;
  title: string;
  difficulty: Difficulty;
  category: string;
}

interface OaConsoleClientProps {
  companyName: string;
  collegeId: string | null;
  initialExams: ExamConfig[];
  initialProblems: OaProblemRow[];
  initialInvites: OaInvite[];
}

export function OaConsoleClient({
  companyName,
  collegeId,
  initialExams,
  initialProblems,
  initialInvites,
}: OaConsoleClientProps) {
  const [tab, setTab] = useState<"invites" | "schedule" | "results">("invites");
  const [exams, setExams] = useState<ExamConfig[]>(initialExams);
  const [problems, setProblems] = useState<OaProblemRow[]>(initialProblems);
  const [invites, setInvites] = useState<OaInvite[]>(initialInvites);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shortlistFilter, setShortlistFilter] = useState<string>("ALL");

  // Invite form
  const [invExamId, setInvExamId] = useState(initialExams[0]?.id ?? "");
  const [invName, setInvName] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invPhone, setInvPhone] = useState("");
  const [invMsg, setInvMsg] = useState<string | null>(null);

  // Schedule OA Exam form
  const [exTitle, setExTitle] = useState("");
  const [exCode, setExCode] = useState("OA-2026");
  const [exDesc, setExDesc] = useState(
    "Online proctored hiring assessment. Zero AI assistance allowed."
  );
  const [exMins, setExMins] = useState(60);
  const [exStrikes, setExStrikes] = useState(3);
  const [exProbs, setExProbs] = useState<string[]>(
    initialProblems.slice(0, 2).map((p) => p.id)
  );
  const [exMsg, setExMsg] = useState<string | null>(null);

  // Custom Coding Problem form
  const [pTitle, setPTitle] = useState("");
  const [pDiff, setPDiff] = useState<Difficulty>("MEDIUM");
  const [pCat, setPCat] = useState("Arrays & Hashing");
  const [pDesc, setPDesc] = useState("");
  const [pCons, setPCons] = useState("1 <= n <= 10^5");
  const [pInput, setPInput] = useState("[[1,2,3]]");
  const [pExpected, setPExpected] = useState("6");
  const [pStarter, setPStarter] = useState(
    "function solve(nums) {\n  return nums.reduce((a, b) => a + b, 0);\n}\n"
  );
  const [pMsg, setPMsg] = useState<string | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const copyLink = async (inv: OaInvite) => {
    const fullUrl = `${origin}/oa/take/${inv.token}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvMsg(null);
    const res = await fetch("/api/oa/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examId: invExamId,
        candidateName: invName,
        candidateEmail: invEmail,
        candidatePhone: invPhone,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setInvMsg(`Error: ${data.error}`);
      return;
    }
    setInvites((prev) => [data.invite, ...prev]);
    setInvName("");
    setInvEmail("");
    setInvPhone("");
    setInvMsg(`Unique assessment link generated: ${origin}${data.path}`);
  };

  const updateShortlist = async (id: string, shortlistStatus: ShortlistStatus) => {
    const res = await fetch("/api/oa/invites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, shortlistStatus }),
    });
    const data = await res.json();
    if (res.ok && data.invite) {
      setInvites((prev) =>
        prev.map((inv) => (inv.id === id ? data.invite : inv))
      );
    }
  };

  const handleScheduleExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setExMsg(null);
    if (exProbs.length === 0) {
      setExMsg("Select at least one coding problem.");
      return;
    }
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collegeId,
        title: exTitle,
        courseCode: exCode,
        description: exDesc,
        durationMin: exMins,
        maxStrikes: exStrikes,
        problemIds: exProbs,
        requireFullscreen: true,
        blockCopyPaste: true,
        detectExtensions: true,
        detectScreenShare: true,
        requireSingleMonitor: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setExMsg(`Error: ${data.error}`);
      return;
    }
    setExams((prev) => [data.exam, ...prev]);
    setInvExamId(data.exam.id);
    setExTitle("");
    setExMsg("Hiring OA scheduled! Go to 'Candidate Links' to send invites.");
  };

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    setPMsg(null);
    const res = await fetch("/api/problems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: pTitle,
        difficulty: pDiff,
        category: pCat,
        description: pDesc,
        constraints: pCons,
        starterJs: pStarter,
        sampleInput: pInput,
        sampleExpected: pExpected,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPMsg(`Error: ${data.error}`);
      return;
    }
    setProblems((prev) => [data.problem, ...prev]);
    setExProbs((prev) => [data.problem.id, ...prev]);
    setPTitle("");
    setPDesc("");
    setPMsg("Question added & auto-selected in OA Scheduler!");
  };

  const filteredResults =
    shortlistFilter === "ALL"
      ? invites
      : invites.filter((i) => i.shortlistStatus === shortlistFilter);

  const shortlistedCount = invites.filter(
    (i) => i.shortlistStatus === "SHORTLISTED"
  ).length;
  const completedCount = invites.filter((i) => i.status === "COMPLETED").length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <ShieldCheck className="h-4 w-4" />
            Corporate Hiring OA Console — Zero-AI Proctored Screening
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">
            {companyName}
          </h1>
        </div>
        <div className="flex gap-3 text-center text-xs">
          <div className="rounded-lg border border-blue-200 bg-white px-4 py-2">
            <div className="text-slate-500">Invites</div>
            <div className="text-lg font-bold text-slate-950">{invites.length}</div>
          </div>
          <div className="rounded-lg border border-blue-200 bg-white px-4 py-2">
            <div className="text-slate-500">Completed</div>
            <div className="text-lg font-bold text-slate-950">{completedCount}</div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2">
            <div className="text-emerald-700">Shortlisted</div>
            <div className="text-lg font-bold text-emerald-800">{shortlistedCount}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "invites" as const, label: "Candidate Links & Invites", icon: Link2 },
          { id: "schedule" as const, label: "Schedule OA & Questions", icon: FilePlus2 },
          { id: "results" as const, label: "Results & Shortlisting", icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Unique Link Invites */}
      {tab === "invites" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateInvite}
            className="rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-950">
              Generate Unique Assessment Link for Candidate
            </h2>
            <p className="text-xs text-slate-500">
              Candidates open their private link directly — no account creation needed.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <select
                required
                value={invExamId}
                onChange={(e) => setInvExamId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Candidate Full Name"
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                type="email"
                placeholder="Candidate Email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                placeholder="Phone (optional)"
                value={invPhone}
                onChange={(e) => setInvPhone(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-emerald-700">
                {invMsg ?? ""}
              </span>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Generate Unique Link
              </button>
            </div>
          </form>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-base font-bold text-slate-950">
              Active Candidate Invites ({invites.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-2.5 pr-3 font-medium">Candidate</th>
                    <th className="pb-2.5 pr-3 font-medium">Assessment</th>
                    <th className="pb-2.5 pr-3 font-medium">Status</th>
                    <th className="pb-2.5 font-medium">Unique Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invites.map((inv) => {
                    const ex = exams.find((e) => e.id === inv.examId);
                    return (
                      <tr key={inv.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-slate-950">
                            {inv.candidateName}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {inv.candidateEmail}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-slate-700">
                          {ex?.title ?? inv.examId}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              inv.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700"
                                : inv.status === "IN_PROGRESS"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <code className="rounded bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-700">
                              /oa/take/{inv.token}
                            </code>
                            <button
                              onClick={() => copyLink(inv)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {copiedId === inv.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copy Link
                                </>
                              )}
                            </button>
                            <a
                              href={`/oa/take/${inv.token}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                            >
                              Open <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Schedule OA & Add Custom Coding Questions */}
      {tab === "schedule" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleScheduleExam}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-950">
              Schedule New Hiring OA
            </h2>
            <input
              required
              placeholder="OA Title (e.g. Backend Engineer Hiring Test)"
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="Code"
                value={exCode}
                onChange={(e) => setExCode(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                type="number"
                min={10}
                max={240}
                value={exMins}
                onChange={(e) => setExMins(Number(e.target.value))}
                placeholder="Mins"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                type="number"
                min={1}
                max={10}
                value={exStrikes}
                onChange={(e) => setExStrikes(Number(e.target.value))}
                placeholder="Strikes"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={exDesc}
              onChange={(e) => setExDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {problems.map((p) => {
                const active = exProbs.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setExProbs((prev) =>
                        active
                          ? prev.filter((id) => id !== p.id)
                          : [...prev, p.id]
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>
            {exMsg && (
              <div className="text-xs font-medium text-emerald-700">{exMsg}</div>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Publish Hiring OA
            </button>
          </form>

          <form
            onSubmit={handleAddProblem}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-950">
              Set Custom Coding Question
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="Problem Title"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <select
                value={pDiff}
                onChange={(e) => setPDiff(e.target.value as Difficulty)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <input
              required
              placeholder="Category"
              value={pCat}
              onChange={(e) => setPCat(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <textarea
              required
              rows={2}
              placeholder="Problem statement..."
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="JSON Input e.g. [[1,2,3]]"
                value={pInput}
                onChange={(e) => setPInput(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
              />
              <input
                required
                placeholder="Expected e.g. 6"
                value={pExpected}
                onChange={(e) => setPExpected(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
              />
            </div>
            <input
              required
              placeholder="Constraints"
              value={pCons}
              onChange={(e) => setPCons(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
            />
            <textarea
              required
              rows={2}
              value={pStarter}
              onChange={(e) => setPStarter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[11px] outline-none"
            />
            {pMsg && (
              <div className="text-xs font-medium text-emerald-700">{pMsg}</div>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Add Question to OA Bank
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: Results & Shortlisting */}
      {tab === "results" && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {["ALL", "SHORTLISTED", "PENDING", "REJECTED"].map((s) => (
                <button
                  key={s}
                  onClick={() => setShortlistFilter(s)}
                  className={`rounded-md px-3 py-1.5 text-[11px] font-semibold ${
                    shortlistFilter === s
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <a
              href={`/api/oa/export?shortlist=${shortlistFilter}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download Results (Excel / CSV)
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3 font-medium">Candidate</th>
                  <th className="pb-2.5 pr-3 font-medium">Score</th>
                  <th className="pb-2.5 pr-3 font-medium">Strikes / Risk</th>
                  <th className="pb-2.5 pr-3 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Shortlisting Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResults.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-950">
                        {inv.candidateName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {inv.candidateEmail}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-slate-900">
                      {inv.score}/{inv.maxScore}
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-600">
                      {inv.strikes} · {inv.riskScore}/100
                    </td>
                    <td className="py-3 pr-3">{inv.status}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(["SHORTLISTED", "PENDING", "REJECTED"] as ShortlistStatus[]).map(
                          (st) => {
                            const active = inv.shortlistStatus === st;
                            return (
                              <button
                                key={st}
                                onClick={() => updateShortlist(inv.id, st)}
                                className={`rounded-md border px-2.5 py-1 text-[10px] font-bold transition ${
                                  active && st === "SHORTLISTED"
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : active && st === "REJECTED"
                                    ? "border-red-600 bg-red-600 text-white"
                                    : active
                                    ? "border-slate-800 bg-slate-800 text-white"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {st}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
