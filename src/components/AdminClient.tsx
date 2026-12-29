"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  ClipboardList,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Inbox,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { runProctorAIPipeline } from "@/lib/proctor-ai";
import { findHighestPlagiarismMatches } from "@/lib/plagiarism";
import type {
  AuditLog,
  College,
  Difficulty,
  ExamAttempt,
  ExamConfig,
  InquiryStatus,
  PracticeQuestion,
  PrepCategory,
  ProctorViolation,
  PublicUser,
  Role,
  ServiceInquiry,
  TenantModule,
} from "@/lib/types";

interface AdminProblemRow {
  id: string;
  title: string;
  difficulty: Difficulty;
  category: string;
}

interface AdminClientProps {
  currentUserId: string;
  role: Role;
  assignedCollegeId: string | null;
  initialColleges: College[];
  initialUsers: PublicUser[];
  initialLogs: AuditLog[];
  initialInquiries: ServiceInquiry[];
  initialExams: ExamConfig[];
  initialAttempts: ExamAttempt[];
  initialViolations: ProctorViolation[];
  initialProblems: AdminProblemRow[];
  initialCustomQuestions: PracticeQuestion[];
  productStats: { name: string; tag: string; activeCount: number; inquiryCount: number }[];
}

const INQUIRY_STATUSES: InquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "DEMO_SCHEDULED",
  "DEPLOYED",
  "CLOSED",
];

const STATUS_STYLE: Record<InquiryStatus, string> = {
  NEW: "bg-blue-50 text-blue-700 border-blue-200",
  CONTACTED: "bg-amber-50 text-amber-700 border-amber-200",
  DEMO_SCHEDULED: "bg-purple-50 text-purple-700 border-purple-200",
  DEPLOYED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-200",
};

export function AdminClient({
  currentUserId,
  role,
  assignedCollegeId,
  initialColleges,
  initialUsers,
  initialLogs,
  initialInquiries,
  initialExams,
  initialAttempts,
  initialViolations,
  initialProblems,
  initialCustomQuestions,
  productStats,
}: AdminClientProps) {
  const isSuper = role === "SUPER_ADMIN";
  const [tab, setTab] = useState<
    "inquiries" | "users" | "tests" | "results" | "colleges" | "products" | "audit"
  >(isSuper ? "inquiries" : "users");

  const [colleges, setColleges] = useState<College[]>(initialColleges);
  const [users, setUsers] = useState<PublicUser[]>(initialUsers);
  const [logs, setLogs] = useState<AuditLog[]>(initialLogs);
  const [inquiries, setInquiries] = useState<ServiceInquiry[]>(initialInquiries);
  const [exams, setExams] = useState<ExamConfig[]>(initialExams);
  const [attempts, setAttempts] = useState<ExamAttempt[]>(initialAttempts);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [problems, setProblems] = useState<AdminProblemRow[]>(initialProblems);
  const [customQuestions, setCustomQuestions] = useState<PracticeQuestion[]>(
    initialCustomQuestions
  );
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [collegeFilter, setCollegeFilter] = useState<string>(
    isSuper ? "ALL" : (assignedCollegeId ?? "ALL")
  );
  const [userSearch, setUserSearch] = useState("");
  const [inqStatusFilter, setInqStatusFilter] = useState<string>("ALL");
  const [inqProductFilter, setInqProductFilter] = useState<string>("ALL");
  const [resultExamFilter, setResultExamFilter] = useState<string>("ALL");
  const [refreshing, setRefreshing] = useState(false);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<PublicUser | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string | boolean>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Create College form
  const [showCollegeForm, setShowCollegeForm] = useState(false);
  const [cName, setCName] = useState("");
  const [cSlug, setCSlug] = useState("");
  const [cDomain, setCDomain] = useState("");
  const [cCity, setCCity] = useState("Ludhiana");
  const [cSeats, setCSeats] = useState(3000);
  const [cPlan, setCPlan] = useState<"STARTER" | "GROWTH" | "ENTERPRISE">("ENTERPRISE");
  const [cModules, setCModules] = useState<TenantModule[]>(["ACADEMIC", "TPC"]);
  const [cSso, setCSso] = useState(true);
  const [collegeMsg, setCollegeMsg] = useState<string | null>(null);

  // Create User form
  const [showUserForm, setShowUserForm] = useState(false);
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uRole, setURole] = useState<"COLLEGE_ADMIN" | "FACULTY" | "STUDENT">("STUDENT");
  const [uCollegeId, setUCollegeId] = useState(
    assignedCollegeId ?? initialColleges[0]?.id ?? ""
  );
  const [uDept, setUDept] = useState("Computer Science");
  const [uRoll, setURoll] = useState("");
  const [userMsg, setUserMsg] = useState<string | null>(null);

  // Create MCQ Question form
  const [mcqCat, setMcqCat] = useState<Exclude<PrepCategory, "CODING">>("APTITUDE");
  const [mcqTopic, setMcqTopic] = useState("");
  const [mcqDiff, setMcqDiff] = useState<Difficulty>("MEDIUM");
  const [mcqPrompt, setMcqPrompt] = useState("");
  const [mcqOpts, setMcqOpts] = useState(["", "", "", ""]);
  const [mcqCorrect, setMcqCorrect] = useState(0);
  const [mcqExp, setMcqExp] = useState("");
  const [mcqStatus, setMcqStatus] = useState<string | null>(null);

  // Create Coding Problem form
  const [pTitle, setPTitle] = useState("");
  const [pDiff, setPDiff] = useState<Difficulty>("MEDIUM");
  const [pCat, setPCat] = useState("Arrays & Hashing");
  const [pDesc, setPDesc] = useState("");
  const [pCons, setPCons] = useState("1 <= n <= 10^5");
  const [pStarter, setPStarter] = useState("function solve(nums) {\n  // return answer\n}\n");
  const [pInput, setPInput] = useState("[[1,2,3]]");
  const [pExpected, setPExpected] = useState("6");
  const [probStatus, setProbStatus] = useState<string | null>(null);

  // Create Exam form
  const [exTitle, setExTitle] = useState("");
  const [exCode, setExCode] = useState("CS-402");
  const [exDesc, setExDesc] = useState("Proctored coding exam with zero-AI lock.");
  const [exMins, setExMins] = useState(60);
  const [exStrikes, setExStrikes] = useState(4);
  const [exRequireFullscreen, setExRequireFullscreen] = useState(true);
  const [exBlockCopyPaste, setExBlockCopyPaste] = useState(true);
  const [exDetectExtensions, setExDetectExtensions] = useState(true);
  const [exDetectScreenShare, setExDetectScreenShare] = useState(true);
  const [exRequireSingleMonitor, setExRequireSingleMonitor] = useState(true);
  const [exRequireCamera, setExRequireCamera] = useState(true);
  const [exRequireMicrophone, setExRequireMicrophone] = useState(true);
  const [exRequireSecureBrowser, setExRequireSecureBrowser] = useState(false);
  const [exRequireMobileCam, setExRequireMobileCam] = useState(false);
  const [inspectAttempt, setInspectAttempt] = useState<ExamAttempt | null>(null);
  const [replayIdx, setReplayIdx] = useState<number>(0);
  const [exCollegeId, setExCollegeId] = useState(
    assignedCollegeId ?? initialColleges[0]?.id ?? ""
  );
  const [exProbIds, setExProbIds] = useState<string[]>(
    initialProblems.slice(0, 2).map((p) => p.id)
  );
  const [exStatus, setExStatus] = useState<string | null>(null);

  const openEditModal = (u: PublicUser) => {
    setEditError(null);
    setEditingUser(u);
    setEditDraft({
      name: u.name ?? "",
      email: u.email ?? "",
      role: u.role,
      collegeId: u.collegeId ?? "",
      isActive: u.isActive,
      newPassword: "",
      phone: u.phone ?? "",
      gender: u.gender ?? "",
      dob: u.dob ?? "",
      address: u.address ?? "",
      rollNumber: u.rollNumber ?? "",
      fatherName: u.fatherName ?? "",
      course: u.course ?? "",
      department: u.department ?? "",
      batch: u.batch ?? "",
      semester: u.semester ? String(u.semester) : "",
      cgpa: u.cgpa ?? "",
      employeeId: u.employeeId ?? "",
      designation: u.designation ?? "",
      qualification: u.qualification ?? "",
      specialization: u.specialization ?? "",
      joiningDate: u.joiningDate ?? "",
    });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError(null);
    setEditSaving(true);
    try {
      const payload: Record<string, unknown> = { ...editDraft };
      if (!payload.newPassword) delete payload.newPassword;
      if (payload.collegeId === "") payload.collegeId = null;

      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Failed to update profile.");
      } else {
        setUsers((prev) =>
          prev.map((u) => (u.id === editingUser.id ? data.user : u))
        );
        setEditingUser(null);
      }
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!window.confirm(`Delete user "${name}" permanently?`)) return;
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
      if (editingUser?.id === id) setEditingUser(null);
    }
  };

  const handleAddMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    setMcqStatus(null);
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: mcqCat,
        topic: mcqTopic,
        difficulty: mcqDiff,
        prompt: mcqPrompt,
        options: mcqOpts,
        correctIndex: mcqCorrect,
        explanation: mcqExp,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMcqStatus(`Error: ${data.error}`);
      return;
    }
    setCustomQuestions((prev) => [data.question, ...prev]);
    setMcqTopic("");
    setMcqPrompt("");
    setMcqOpts(["", "", "", ""]);
    setMcqExp("");
    setMcqStatus("Saved! Question is now live inside student TPC Tests.");
  };

  const handleAddProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    setProbStatus(null);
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
      setProbStatus(`Error: ${data.error}`);
      return;
    }
    setProblems((prev) => [data.problem, ...prev]);
    setExProbIds((prev) => [data.problem.id, ...prev]);
    setPTitle("");
    setPDesc("");
    setProbStatus("Coding problem created and added to Exam Builder!");
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setExStatus(null);
    if (exProbIds.length === 0) {
      setExStatus("Select at least one coding problem.");
      return;
    }
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        collegeId: exCollegeId,
        title: exTitle,
        courseCode: exCode,
        description: exDesc,
        durationMin: exMins,
        maxStrikes: exStrikes,
        problemIds: exProbIds,
        requireFullscreen: exRequireFullscreen,
        blockCopyPaste: exBlockCopyPaste,
        detectExtensions: exDetectExtensions,
        detectScreenShare: exDetectScreenShare,
        requireSingleMonitor: exRequireSingleMonitor,
        requireCamera: exRequireCamera,
        requireMicrophone: exRequireMicrophone,
        requireSecureBrowser: exRequireSecureBrowser,
        requireMobileCam: exRequireMobileCam,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setExStatus(`Error: ${data.error}`);
      return;
    }
    setExams((prev) => [data.exam, ...prev]);
    setExTitle("");
    setExStatus("New proctored exam published live!");
  };

  const refreshInquiries = async () => {
    setRefreshing(true);
    try {
      const [inqRes, audRes] = await Promise.all([
        fetch("/api/inquiries"),
        fetch("/api/audit"),
      ]);
      const inqData = await inqRes.json();
      const audData = await audRes.json();
      if (inqData.inquiries) setInquiries(inqData.inquiries);
      if (audData.logs) setLogs(audData.logs);
    } finally {
      setRefreshing(false);
    }
  };

  const updateInquiryStatus = async (id: string, status: InquiryStatus) => {
    const res = await fetch("/api/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok && data.inquiry) {
      setInquiries((prev) =>
        prev.map((item) => (item.id === id ? data.inquiry : item))
      );
    }
  };

  const handleOnboardCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setCollegeMsg(null);
    const res = await fetch("/api/colleges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: cName,
        slug: cSlug || cName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        domain: cDomain,
        city: cCity,
        plan: cPlan,
        enabledModules: cModules.length > 0 ? cModules : ["ACADEMIC"],
        maxStudents: cSeats,
        ssoEnabled: cSso,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCollegeMsg(data.error || "Failed to onboard college.");
      return;
    }
    setColleges((prev) => [data.college, ...prev]);
    setShowCollegeForm(false);
    setCName("");
    setCSlug("");
    setCDomain("");
  };

  const toggleCollegeModule = async (col: College, mod: TenantModule) => {
    const current = col.enabledModules ?? ["ACADEMIC", "TPC"];
    const next = current.includes(mod)
      ? current.filter((m) => m !== mod)
      : [...current, mod];
    if (next.length === 0) return;
    const res = await fetch("/api/colleges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collegeId: col.id, enabledModules: next }),
    });
    const data = await res.json();
    if (res.ok && data.college) {
      setColleges((prev) =>
        prev.map((c) => (c.id === col.id ? data.college : c))
      );
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserMsg(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: uName,
        email: uEmail,
        role: uRole,
        collegeId: uCollegeId,
        department: uDept,
        rollNumber: uRoll || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setUserMsg(data.error || "Failed to create user.");
      return;
    }
    setUsers((prev) => [data.user, ...prev]);
    setShowUserForm(false);
    setUName("");
    setUEmail("");
    setURoll("");
  };

  const totalSeats = colleges.reduce((a, c) => a + c.maxStudents, 0);
  const totalActive = colleges.reduce((a, c) => a + c.activeStudents, 0);
  const newLeadCount = inquiries.filter((i) => i.status === "NEW").length;

  const uniqueProducts = Array.from(
    new Set([
      ...productStats.map((p) => p.name),
      ...inquiries.map((i) => i.product),
    ])
  );

  const filteredInquiries = inquiries.filter((i) => {
    if (inqStatusFilter !== "ALL" && i.status !== inqStatusFilter) return false;
    if (inqProductFilter !== "ALL" && i.product !== inqProductFilter) return false;
    return true;
  });

  const filteredUsers = users.filter((u) => {
    if (isSuper && collegeFilter !== "ALL" && u.collegeId !== collegeFilter) {
      return false;
    }
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.rollNumber ?? "").toLowerCase().includes(q) ||
        (u.phone ?? "").toLowerCase().includes(q) ||
        (u.collegeName ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const collegeFilteredExams =
    isSuper && collegeFilter !== "ALL"
      ? exams.filter((e) => e.collegeId === collegeFilter)
      : exams;

  const filteredAttempts = attempts.filter((a) => {
    if (isSuper && collegeFilter !== "ALL" && a.collegeId !== collegeFilter) {
      return false;
    }
    if (resultExamFilter !== "ALL" && a.examId !== resultExamFilter) {
      return false;
    }
    return true;
  });

  const handleResetAttempt = async (attempt: ExamAttempt, examTitle: string) => {
    const ok = window.confirm(
      `Clean & reset "${examTitle}" for ${attempt.studentName}?\n\nThis will clear their current attempt, score, violations, and exam submissions so they can restart fresh.`
    );
    if (!ok) return;
    setResettingId(attempt.id);
    setResetNotice(null);
    try {
      const res = await fetch(`/api/exams/${attempt.examId}/reset-attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: attempt.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetNotice(data.error || "Could not reset attempt.");
        return;
      }
      setAttempts((prev) => prev.filter((x) => x.id !== attempt.id));
      setResetNotice(
        data.message || `Cleaned attempt for ${attempt.studentName}.`
      );
    } finally {
      setResettingId(null);
    }
  };

  const tabs = [
    ...(isSuper
      ? [{ id: "inquiries" as const, label: "Leads", icon: Inbox, badge: newLeadCount }]
      : []),
    { id: "users" as const, label: "Profiles & RBAC", icon: Users },
    { id: "tests" as const, label: "Tests & Questions", icon: FilePlus2 },
    { id: "results" as const, label: "Results & Export", icon: ClipboardList },
    { id: "colleges" as const, label: "Tenants", icon: Building2 },
    { id: "products" as const, label: "Products", icon: Layers },
    { id: "audit" as const, label: "Audit", icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            {isSuper
              ? "SUDHIR TUTORIALS · Super Admin (Full Control)"
              : "College Admin · Tenant Management"}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Admin Command Center
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            Courses &amp; Material
          </Link>
          <button
            onClick={refreshInquiries}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          {isSuper && (
            <button
              onClick={() => {
                setTab("colleges");
                setShowCollegeForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Onboard College
            </button>
          )}
          <button
            onClick={() => {
              setTab("users");
              setShowUserForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add User
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      {/* KPI Strip */}
      {isSuper && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3">
          <div className="text-xs font-semibold text-blue-900">
            College-Wise View (Students, Faculty, Exams &amp; Results)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={collegeFilter}
              onChange={(e) => {
                const val = e.target.value;
                setCollegeFilter(val);
                if (val !== "ALL") {
                  setExCollegeId(val);
                  setUCollegeId(val);
                }
                setResultExamFilter("ALL");
              }}
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-600"
            >
              <option value="ALL">All Colleges ({colleges.length})</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {collegeFilter !== "ALL" && (
              <button
                onClick={() => {
                  setCollegeFilter("ALL");
                  setResultExamFilter("ALL");
                }}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Users</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-950">
            {users.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Live Exams &amp; Custom MCQs
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-950">
            {exams.length}{" "}
            <span className="text-xs font-medium text-slate-400">
              exams · {customQuestions.length} MCQs
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Exam Attempts Recorded
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-950">
            {attempts.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Seats Allocated
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-950">
            {totalActive.toLocaleString()}
            <span className="ml-1 text-xs font-medium text-slate-400">
              / {totalSeats.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {typeof t.badge === "number" && t.badge > 0 && (
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-blue-500 text-white" : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── TAB: PROFILES & RBAC (FULL EDITABLE DETAILS) ─── */}
      {tab === "users" && (
        <div className="space-y-5">
          {showUserForm && (
            <form
              onSubmit={handleCreateUser}
              className="rounded-xl border border-blue-200 bg-white p-6"
            >
              <h2 className="text-base font-bold text-slate-950">
                Add New User Account
              </h2>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <input
                  required
                  placeholder="Full Name"
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  required
                  type="email"
                  placeholder="Institutional Email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <select
                  value={uRole}
                  onChange={(e) =>
                    setURole(
                      e.target.value as "COLLEGE_ADMIN" | "FACULTY" | "STUDENT"
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                >
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty / TPC</option>
                  <option value="COLLEGE_ADMIN">College Admin</option>
                </select>
                <select
                  value={uCollegeId}
                  disabled={!isSuper}
                  onChange={(e) => setUCollegeId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none disabled:opacity-60"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Department / Branch"
                  value={uDept}
                  onChange={(e) => setUDept(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  placeholder="Roll No / Employee ID"
                  value={uRoll}
                  onChange={(e) => setURoll(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                {userMsg && (
                  <span className="text-xs text-red-600">{userMsg}</span>
                )}
                <button
                  type="button"
                  onClick={() => setShowUserForm(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Create Account (pw: CodeSoch@2026)
                </button>
              </div>
            </form>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, roll no, phone..."
                  className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                />
                <div className="flex flex-wrap gap-1">
                  {["ALL", "SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY", "STUDENT"].map(
                    (r) => (
                      <button
                        key={r}
                        onClick={() => setRoleFilter(r)}
                        className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                          roleFilter === r
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-600 hover:text-slate-950"
                        }`}
                      >
                        {r.replace("_", " ")}
                      </button>
                    )
                  )}
                </div>
              </div>
              <span className="text-xs text-slate-500">
                Showing {filteredUsers.length} profile(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-2.5 pr-3 font-medium">Name &amp; Contact</th>
                    <th className="pb-2.5 pr-3 font-medium">Role &amp; Status</th>
                    <th className="pb-2.5 pr-3 font-medium">College</th>
                    <th className="pb-2.5 pr-3 font-medium">Academic / Faculty Details</th>
                    <th className="pb-2.5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 align-top">
                        <div className="font-semibold text-slate-950">{u.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">{u.email}</div>
                        <div className="text-[11px] text-slate-500">{u.phone ?? "—"}</div>
                      </td>
                      <td className="py-3 pr-3 align-top">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {u.role.replace("_", " ")}
                        </span>
                        <div className="mt-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {u.isActive ? "Active" : "Suspended"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3 align-top text-slate-600">
                        {u.collegeName}
                      </td>
                      <td className="py-3 pr-3 align-top text-[11px] text-slate-600">
                        {u.role === "STUDENT" ? (
                          <div className="space-y-0.5">
                            <div>
                              <strong>Roll:</strong> {u.rollNumber ?? "—"} ·{" "}
                              <strong>Batch:</strong> {u.batch ?? "—"}
                            </div>
                            <div>
                              <strong>Course:</strong> {u.course ?? "—"} ({u.department ?? "—"}) · Sem {u.semester ?? "—"}
                            </div>
                            <div>
                              <strong>Father:</strong> {u.fatherName ?? "—"} ·{" "}
                              <strong>CGPA:</strong> {u.cgpa ?? "—"}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div>
                              <strong>ID:</strong> {u.employeeId ?? "—"} ·{" "}
                              <strong>{u.designation ?? "—"}</strong>
                            </div>
                            <div>
                              <strong>Dept:</strong> {u.department ?? "—"} ·{" "}
                              <strong>Qual:</strong> {u.qualification ?? "—"}
                            </div>
                            {u.specialization && (
                              <div>
                                <strong>Spec:</strong> {u.specialization}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 align-top">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          {isSuper && u.id !== currentUserId && (
                            <button
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="inline-flex items-center rounded-md border border-red-200 bg-red-50 p-1 text-red-600 hover:bg-red-100"
                              title="Delete user"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ─── TAB: TESTS & QUESTIONS BUILDER ─── */}
      {tab === "tests" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Create MCQ Question */}
          <form
            onSubmit={handleAddMcq}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-950">
              Add New Placement MCQ Question
            </h2>
            <p className="text-xs text-slate-500">
              Immediately appears inside student TPC Practice Tests.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={mcqCat}
                onChange={(e) =>
                  setMcqCat(e.target.value as Exclude<PrepCategory, "CODING">)
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none"
              >
                <option value="APTITUDE">Aptitude</option>
                <option value="ENGLISH_VERBAL">English / Verbal</option>
                <option value="OS">Operating Systems</option>
                <option value="NETWORKS">Networks</option>
                <option value="SYSTEM_DESIGN">System Design</option>
              </select>
              <input
                required
                placeholder="Topic (e.g. Paging)"
                value={mcqTopic}
                onChange={(e) => setMcqTopic(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs outline-none"
              />
              <select
                value={mcqDiff}
                onChange={(e) => setMcqDiff(e.target.value as Difficulty)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <textarea
              required
              rows={2}
              placeholder="Enter question prompt..."
              value={mcqPrompt}
              onChange={(e) => setMcqPrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              {mcqOpts.map((opt, idx) => (
                <input
                  key={idx}
                  required
                  placeholder={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const next = [...mcqOpts];
                    next[idx] = e.target.value;
                    setMcqOpts(next);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={mcqCorrect}
                onChange={(e) => setMcqCorrect(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none"
              >
                <option value={0}>Correct: Opt 1</option>
                <option value={1}>Correct: Opt 2</option>
                <option value={2}>Correct: Opt 3</option>
                <option value={3}>Correct: Opt 4</option>
              </select>
              <input
                required
                placeholder="Explanation"
                value={mcqExp}
                onChange={(e) => setMcqExp(e.target.value)}
                className="col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
            </div>
            {mcqStatus && (
              <div className="text-xs font-medium text-emerald-700">{mcqStatus}</div>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add MCQ Question
            </button>
          </form>

          {/* Create Coding Problem */}
          <form
            onSubmit={handleAddProblem}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-bold text-slate-950">
              Add New Coding Problem
            </h2>
            <p className="text-xs text-slate-500">
              Appears in the Coding IDE and Exam Builder below.
            </p>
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
              placeholder="Category (e.g. Trees, DP, Arrays)"
              value={pCat}
              onChange={(e) => setPCat(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <textarea
              required
              rows={2}
              placeholder="Problem description..."
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
            />
            <input
              required
              placeholder="Constraints"
              value={pCons}
              onChange={(e) => setPCons(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder='Sample JSON Input e.g. [[1,2]]'
                value={pInput}
                onChange={(e) => setPInput(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
              />
              <input
                required
                placeholder="Expected Output e.g. 3"
                value={pExpected}
                onChange={(e) => setPExpected(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none"
              />
            </div>
            <textarea
              required
              rows={2}
              value={pStarter}
              onChange={(e) => setPStarter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[11px] outline-none"
            />
            {probStatus && (
              <div className="text-xs font-medium text-emerald-700">{probStatus}</div>
            )}
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Create Coding Problem
            </button>
          </form>

          {/* Create Exam / Test */}
          <form
            onSubmit={handleCreateExam}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2"
          >
            <h2 className="text-base font-bold text-slate-950">
              Create &amp; Publish New Test / Proctored Exam
            </h2>
            <div className="grid gap-3 md:grid-cols-4">
              <input
                required
                placeholder="Exam / Test Title"
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                required
                placeholder="Code (e.g. CS-402)"
                value={exCode}
                onChange={(e) => setExCode(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <select
                value={exCollegeId}
                disabled={!isSuper}
                onChange={(e) => setExCollegeId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none disabled:opacity-60"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <input
                required
                placeholder="Description / instructions"
                value={exDesc}
                onChange={(e) => setExDesc(e.target.value)}
                className="md:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                type="number"
                min={10}
                max={240}
                value={exMins}
                onChange={(e) => setExMins(Number(e.target.value))}
                placeholder="Minutes"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
              <input
                type="number"
                min={1}
                max={10}
                value={exStrikes}
                onChange={(e) => setExStrikes(Number(e.target.value))}
                placeholder="Max Strikes"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
              {[
                ["Fullscreen Lock", exRequireFullscreen, setExRequireFullscreen],
                ["Block Copy/Paste", exBlockCopyPaste, setExBlockCopyPaste],
                ["Extension Scan", exDetectExtensions, setExDetectExtensions],
                ["Screen-Share Guard", exDetectScreenShare, setExDetectScreenShare],
                ["Single Monitor", exRequireSingleMonitor, setExRequireSingleMonitor],
                ["Live Camera Proctor", exRequireCamera, setExRequireCamera],
                ["Live Voice Proctor", exRequireMicrophone, setExRequireMicrophone],
                ["Require Secure Browser (.exe)", exRequireSecureBrowser, setExRequireSecureBrowser],
                ["Mobile Secondary Camera (QR)", exRequireMobileCam, setExRequireMobileCam],
              ].map(([label, val, setter]) => (
                <label
                  key={label as string}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={val as boolean}
                    onChange={(e) =>
                      (setter as (v: boolean) => void)(e.target.checked)
                    }
                    className="accent-blue-600"
                  />
                  {label as string}
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {problems.map((p) => {
                const picked = exProbIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setExProbIds((prev) =>
                        picked
                          ? prev.filter((id) => id !== p.id)
                          : [...prev, p.id]
                      )
                    }
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition ${
                      picked
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white text-slate-600"
                    }`}
                  >
                    {p.title} ({p.difficulty})
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-xs font-medium text-emerald-700">
                {exStatus ?? `${exams.length} exam(s) live currently`}
              </span>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Publish Exam
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── TAB: RESULTS & EXCEL / PDF EXPORTS ─── */}
      {tab === "results" && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                Exam Results &amp; Export Center
              </h2>
              <p className="text-xs text-slate-500">
                Download complete student scorecards with Roll No, Father&apos;s Name, Course/Batch, Strikes &amp; Risk.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={resultExamFilter}
                onChange={(e) => setResultExamFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
              >
                <option value="ALL">All Exams</option>
                {collegeFilteredExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
              <a
                href={`/api/results/export?examId=${resultExamFilter}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download Excel (.csv)
              </a>
              <Link
                href={`/admin/results?examId=${resultExamFilter}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <FileText className="h-3.5 w-3.5" />
                View / Download PDF
              </Link>
            </div>
          </div>

          {resetNotice && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
              {resetNotice}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3 font-medium">Student &amp; Roll No</th>
                  <th className="pb-2.5 pr-3 font-medium">Exam</th>
                  <th className="pb-2.5 pr-3 font-medium">Score</th>
                  <th className="pb-2.5 pr-3 font-medium">Strikes</th>
                  <th className="pb-2.5 pr-3 font-medium">Risk</th>
                  <th className="pb-2.5 pr-3 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttempts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      No exam attempts recorded for the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredAttempts.map((a) => {
                    const ex = exams.find((e) => e.id === a.examId);
                    const examTitle = ex?.title ?? a.examId;
                    return (
                      <tr key={a.id}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-slate-950">{a.studentName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {a.rollNumber ?? "—"}
                          </div>
                        </td>
                        <td className="py-3 pr-3 text-slate-700">
                          {examTitle}
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-slate-900">
                          {a.score}/{a.maxScore}
                        </td>
                        <td className="py-3 pr-3 font-mono text-slate-600">{a.strikes}</td>
                        <td className="py-3 pr-3 font-mono font-semibold text-amber-700">
                          {a.riskScore}%
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              {a.status.replace("_", " ")}
                            </span>
                            {a.needsHumanReview && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Human Review
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setReplayIdx(0);
                                setInspectAttempt(a);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100"
                              title="View AI integrity report, gaze tracking & screenshot proofs"
                            >
                              <Eye className="h-3 w-3" />
                              AI Proof
                            </button>
                            <button
                              type="button"
                              disabled={resettingId === a.id}
                              onClick={() => handleResetAttempt(a, examTitle)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                              title="Reset this student's test attempt so they can restart"
                            >
                              <RotateCcw className="h-3 w-3" />
                              {resettingId === a.id ? "Resetting..." : "Reset"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ─── TAB: LEADS ─── */}
      {tab === "inquiries" && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-950">
              Product Deploy &amp; Contact Requests
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={inqProductFilter}
                onChange={(e) => setInqProductFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
              >
                <option value="ALL">All Products</option>
                {uniqueProducts.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={inqStatusFilter}
                onChange={(e) => setInqStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
              >
                <option value="ALL">All Statuses</option>
                {INQUIRY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-3 pr-3 font-medium">Type</th>
                  <th className="pb-3 pr-3 font-medium">Product</th>
                  <th className="pb-3 pr-3 font-medium">Organization</th>
                  <th className="pb-3 pr-3 font-medium">Message</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3.5 pr-3 align-top">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          inq.actionType === "DEPLOY"
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {inq.actionType}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 align-top font-semibold text-slate-900">
                      {inq.product}
                    </td>
                    <td className="py-3.5 pr-3 align-top">
                      <div className="font-semibold text-slate-900">
                        {inq.organization}
                      </div>
                      <div className="text-slate-600">{inq.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {inq.email}
                      </div>
                    </td>
                    <td className="max-w-xs py-3.5 pr-3 align-top text-slate-600">
                      {inq.message}
                    </td>
                    <td className="py-3.5 align-top">
                      <select
                        value={inq.status}
                        onChange={(e) =>
                          updateInquiryStatus(
                            inq.id,
                            e.target.value as InquiryStatus
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold outline-none ${
                          STATUS_STYLE[inq.status]
                        }`}
                      >
                        {INQUIRY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ─── TAB: TENANTS ─── */}
      {tab === "colleges" && (
        <div className="space-y-5">
          {showCollegeForm && isSuper && (
            <form
              onSubmit={handleOnboardCollege}
              className="rounded-xl border border-blue-200 bg-white p-6"
            >
              <h2 className="text-base font-bold text-slate-950">
                Onboard New College / Company Tenant
              </h2>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <input
                  required
                  placeholder="Tenant Name"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  required
                  placeholder="Slug"
                  value={cSlug}
                  onChange={(e) => setCSlug(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  required
                  placeholder="Domain"
                  value={cDomain}
                  onChange={(e) => setCDomain(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  required
                  placeholder="City"
                  value={cCity}
                  onChange={(e) => setCCity(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <input
                  type="number"
                  min={100}
                  max={100000}
                  value={cSeats}
                  onChange={(e) => setCSeats(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none"
                />
                <select
                  value={cPlan}
                  onChange={(e) =>
                    setCPlan(e.target.value as "STARTER" | "GROWTH" | "ENTERPRISE")
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                >
                  <option value="STARTER">Starter</option>
                  <option value="GROWTH">Growth</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </select>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {(["ACADEMIC", "TPC", "CORPORATE_OA"] as TenantModule[]).map(
                  (mod) => {
                    const active = cModules.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() =>
                          setCModules((prev) =>
                            prev.includes(mod)
                              ? prev.length > 1
                                ? prev.filter((m) => m !== mod)
                                : prev
                              : [...prev, mod]
                          )
                        }
                        className={`rounded-lg border px-3 py-1 text-[11px] font-semibold ${
                          active
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-600"
                        }`}
                      >
                        {mod}
                      </button>
                    );
                  }
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={cSso}
                    onChange={(e) => setCSso(e.target.checked)}
                  />
                  Enable SSO
                </label>
                <div className="flex gap-2">
                  {collegeMsg && (
                    <span className="text-xs text-red-600">{collegeMsg}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCollegeForm(false)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Create
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {colleges.map((col) => (
              <div
                key={col.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <h3 className="text-sm font-bold text-slate-950">{col.name}</h3>
                <div className="font-mono text-[11px] text-blue-600">
                  @{col.domain}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(["ACADEMIC", "TPC", "CORPORATE_OA"] as TenantModule[]).map(
                    (mod) => {
                      const enabled = (col.enabledModules ?? []).includes(mod);
                      return (
                        <button
                          key={mod}
                          type="button"
                          disabled={!isSuper}
                          onClick={() => toggleCollegeModule(col, mod)}
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                            enabled
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-slate-50 text-slate-400"
                          }`}
                        >
                          {mod === "ACADEMIC"
                            ? "Academic"
                            : mod === "TPC"
                            ? "TPC"
                            : "OA"}
                        </button>
                      );
                    }
                  )}
                </div>
                <div className="mt-3 text-[11px] text-slate-500">
                  {col.activeStudents.toLocaleString()} /{" "}
                  {col.maxStudents.toLocaleString()} seats · {col.city}
                </div>
                {isSuper && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <button
                      onClick={() => {
                        setCollegeFilter(col.id);
                        setUCollegeId(col.id);
                        setTab("users");
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Students &amp; Faculty
                    </button>
                    <button
                      onClick={() => {
                        setCollegeFilter(col.id);
                        setExCollegeId(col.id);
                        setTab("tests");
                      }}
                      className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      Conduct Exam
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB: PRODUCTS ─── */}
      {tab === "products" && (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {productStats.map((ps) => (
            <div
              key={ps.name}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                {ps.tag}
              </span>
              <h3 className="mt-2.5 text-sm font-bold text-slate-950">{ps.name}</h3>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                <span className="text-slate-500">Inquiries</span>
                <span className="font-bold text-blue-600">
                  {inquiries.filter((i) => i.product === ps.name).length}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── TAB: AUDIT ─── */}
      {tab === "audit" && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-slate-950">
            Security &amp; Activity Audit Trail
          </h2>
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-slate-200 bg-[#f8fafc] p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-blue-700">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="mt-1 text-slate-700">{log.details}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ─── FULL EDIT PROFILE MODAL ─── */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveUser}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                  Edit Full Profile
                </div>
                <h3 className="text-lg font-bold text-slate-950">
                  {editingUser.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ["name", "Full Name"],
                ["email", "Email"],
                ["phone", "Phone Number"],
                ["gender", "Gender"],
                ["dob", "Date of Birth"],
                ["address", "Address / City"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    {label}
                  </label>
                  <input
                    value={String(editDraft[key] ?? "")}
                    onChange={(e) =>
                      setEditDraft((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                  />
                </div>
              ))}

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Role
                </label>
                <select
                  value={String(editDraft.role ?? "STUDENT")}
                  disabled={!isSuper && editDraft.role === "SUPER_ADMIN"}
                  onChange={(e) =>
                    setEditDraft((prev) => ({ ...prev, role: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
                >
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty / TPC</option>
                  <option value="COLLEGE_ADMIN">College Admin</option>
                  {isSuper && <option value="SUPER_ADMIN">Super Admin</option>}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  College / Tenant
                </label>
                <select
                  value={String(editDraft.collegeId ?? "")}
                  disabled={!isSuper}
                  onChange={(e) =>
                    setEditDraft((prev) => ({
                      ...prev,
                      collegeId: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none disabled:opacity-60"
                >
                  {isSuper && <option value="">Global (Sudhir Tutorials)</option>}
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {editDraft.role === "STUDENT" ? (
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                {[
                  ["rollNumber", "Roll Number"],
                  ["fatherName", "Father's Name"],
                  ["course", "Course (e.g. B.Tech)"],
                  ["department", "Branch / Dept"],
                  ["batch", "Batch (e.g. 2022-2026)"],
                  ["semester", "Semester"],
                  ["cgpa", "CGPA"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {label}
                    </label>
                    <input
                      value={String(editDraft[key] ?? "")}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                {[
                  ["employeeId", "Employee ID"],
                  ["designation", "Designation"],
                  ["qualification", "Qualification"],
                  ["specialization", "Specialization"],
                  ["department", "Department"],
                  ["joiningDate", "Joining Date"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {label}
                    </label>
                    <input
                      value={String(editDraft[key] ?? "")}
                      onChange={(e) =>
                        setEditDraft((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Reset Password (optional)
                </label>
                <input
                  type="password"
                  placeholder="Leave blank to keep existing"
                  value={String(editDraft.newPassword ?? "")}
                  onChange={(e) =>
                    setEditDraft((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(editDraft.isActive)}
                  onChange={(e) =>
                    setEditDraft((prev) => ({
                      ...prev,
                      isActive: e.target.checked,
                    }))
                  }
                />
                Account Active (uncheck to suspend)
              </label>
            </div>

            {editError && (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {editError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {editSaving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── AI INTEGRITY PIPELINE & SCREENSHOT PROOFS MODAL ─── */}
      {inspectAttempt && (() => {
        const attViolations = initialViolations.filter(
          (v) => v.attemptId === inspectAttempt.id
        );
        const ai = runProctorAIPipeline(attViolations);
        const proofs = attViolations.filter((v) => Boolean(v.evidenceImage));
        const peerAttempts = attempts.filter(
          (a) => a.examId === inspectAttempt.examId
        );
        const plagiarismMatches = findHighestPlagiarismMatches({
          targetAttemptId: inspectAttempt.id,
          targetAnswers: inspectAttempt.answers ?? {},
          peerAttempts,
        });
        const replayList = inspectAttempt.codeReplay ?? [];
        const activeSnap = replayList[Math.min(replayIdx, Math.max(0, replayList.length - 1))];
        const mobileSnaps = inspectAttempt.mobileSnapshots ?? [];
        const verdictStyle =
          ai.verdict === "HIGH_RISK_CHEATING"
            ? "border-red-200 bg-red-50 text-red-800"
            : ai.verdict === "NEEDS_HUMAN_REVIEW"
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : ai.verdict === "LOW_RISK"
            ? "border-blue-200 bg-blue-50 text-blue-800"
            : "border-emerald-200 bg-emerald-50 text-emerald-800";

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    Explainable AI Proctoring Pipeline
                  </div>
                  <h3 className="mt-0.5 text-xl font-bold text-slate-950">
                    {inspectAttempt.studentName}{" "}
                    <span className="font-mono text-sm font-normal text-slate-500">
                      ({inspectAttempt.rollNumber ?? "—"})
                    </span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectAttempt(null)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Risk % + Verdict Banner */}
              <div className={`mt-4 rounded-xl border p-4 ${verdictStyle}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider">
                      Verdict: {ai.verdict.replace(/_/g, " ")}
                    </div>
                    <p className="mt-1 text-xs">{ai.summary}</p>
                    <p className="mt-1 text-[11px] font-semibold">
                      Recommendation: {ai.recommendation}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 px-4 py-2 text-center shadow-sm">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Risk %
                    </div>
                    <div className="font-mono text-2xl font-extrabold text-slate-950">
                      {ai.riskPct}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Multi-Signal Weighted Breakdown + Eye Tracking */}
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Signal Breakdown (Weighted)
                  </div>
                  {ai.signals.map((sig) => (
                    <div key={sig.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {sig.category} ({sig.count})
                        </span>
                        <span className="font-mono font-semibold text-slate-600">
                          +{sig.contributionPct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            sig.contributionPct >= 30
                              ? "bg-red-500"
                              : sig.contributionPct > 0
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(100, sig.contributionPct * 2)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Eye / Gaze Movement Log
                  </div>
                  <div className="text-sm font-bold text-slate-950">
                    {ai.eyeballEvents} off-screen gaze event(s)
                  </div>
                  {Object.keys(ai.gazeDirections).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Candidate eyes stayed centered on screen throughout monitored frames.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(ai.gazeDirections).map(([dir, cnt]) => (
                        <span
                          key={dir}
                          className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
                        >
                          {dir}: {cnt}x
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 text-[11px] text-slate-500">
                    Total flags recorded: <strong>{attViolations.length}</strong> · Screenshot proofs: <strong>{proofs.length}</strong>
                  </div>
                </div>
              </div>

              {/* Screenshot Proofs Gallery */}
              <div className="mt-5">
                <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Captured Screenshot Proofs ({proofs.length})
                </div>
                {proofs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                    No camera screenshot proofs were captured for this attempt.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {proofs.map((v) => (
                      <div
                        key={v.id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <a href={v.evidenceImage} target="_blank" rel="noreferrer">
                          <img
                            src={v.evidenceImage}
                            alt={`Proof for ${v.type}`}
                            className="h-40 w-full bg-black object-cover"
                          />
                        </a>
                        <div className="p-2.5 text-[11px]">
                          <div className="font-bold text-red-700">{v.type}</div>
                          <div className="mt-0.5 text-slate-600">{v.message}</div>
                          <div className="mt-1 font-mono text-[10px] text-slate-400">
                            {new Date(v.createdAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ID Verification Selfie & Single-Device IP Info */}
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                    ID Selfie Verification
                  </div>
                  {inspectAttempt.idPhotoSnapshot ? (
                    <div className="flex items-center gap-3">
                      <a href={inspectAttempt.idPhotoSnapshot} target="_blank" rel="noreferrer">
                        <img
                          src={inspectAttempt.idPhotoSnapshot}
                          alt="Verified ID Selfie"
                          className="h-20 w-28 rounded-lg border border-emerald-300 object-cover"
                        />
                      </a>
                      <div className="text-xs text-slate-700">
                        <div className="font-bold text-emerald-700">Verified at Entry</div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {inspectAttempt.idVerifiedAt
                            ? new Date(inspectAttempt.idVerifiedAt).toLocaleString()
                            : "—"}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">
                      No ID selfie captured yet for this attempt.
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="mb-2 font-bold uppercase tracking-wider text-slate-600">
                    Single-Device &amp; Network Integrity
                  </div>
                  <div className="space-y-1 text-slate-700">
                    <div>
                      <strong>Start IP:</strong>{" "}
                      <span className="font-mono">{inspectAttempt.startIp ?? "—"}</span>
                    </div>
                    <div>
                      <strong>Last IP:</strong>{" "}
                      <span className="font-mono">{inspectAttempt.lastIp ?? "—"}</span>
                    </div>
                    <div>
                      <strong>IP Anomaly:</strong>{" "}
                      {inspectAttempt.startIp &&
                      inspectAttempt.lastIp &&
                      inspectAttempt.startIp !== inspectAttempt.lastIp ? (
                        <span className="font-bold text-red-600">Changed Mid-Exam!</span>
                      ) : (
                        <span className="font-semibold text-emerald-700">Consistent</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cross-Student Plagiarism Check */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Cross-Student Code Plagiarism Check (4-Gram Token Jaccard)
                </div>
                {plagiarismMatches.length === 0 ? (
                  <div className="text-xs text-emerald-700">
                    No high similarity (&ge;35%) matches found against peers in this exam.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {plagiarismMatches.map((m) => (
                      <div
                        key={m.attemptId}
                        className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                      >
                        <span>
                          <strong>{m.studentName}</strong> ({m.rollNumber ?? "—"}) · Problem {m.problemId}
                        </span>
                        <span className="font-mono font-bold">{m.similarityPct}% match</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Code Replay Timeline Slider */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Code Replay Timeline ({replayList.length} snapshots)
                  </span>
                  {activeSnap && (
                    <span className="font-mono text-[10px] text-slate-500">
                      {new Date(activeSnap.ts).toLocaleTimeString()} · {activeSnap.len} chars
                    </span>
                  )}
                </div>
                {replayList.length === 0 ? (
                  <div className="text-xs text-slate-500">
                    No code replay snapshots recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, replayList.length - 1)}
                      value={Math.min(replayIdx, Math.max(0, replayList.length - 1))}
                      onChange={(e) => setReplayIdx(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                    <pre className="max-h-48 overflow-auto rounded-lg bg-[#0d1117] p-3 font-mono text-[11px] leading-5 text-slate-100">
                      {activeSnap?.code}
                    </pre>
                  </div>
                )}
              </div>

              {/* Secondary Mobile Desk Camera Snapshots */}
              <div className="mt-5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Mobile Desk / Side Camera Snapshots ({mobileSnaps.length})
                </div>
                {mobileSnaps.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                    No secondary mobile camera snapshots uploaded.
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {mobileSnaps.slice(0, 6).map((s, idx) => (
                      <a
                        key={idx}
                        href={s.image}
                        target="_blank"
                        rel="noreferrer"
                        className="overflow-hidden rounded-lg border border-slate-200 bg-black"
                      >
                        <img
                          src={s.image}
                          alt={`Mobile desk view ${idx + 1}`}
                          className="h-28 w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
