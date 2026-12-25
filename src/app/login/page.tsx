"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const DEMO_ACCOUNTS = [
  {
    key: "STUDENT",
    label: "Student (Academic + TPC)",
    name: "Aarav Verma",
    email: "aarav.verma@nit-delhi.edu",
    college: "NIT Delhi · Both",
  },
  {
    key: "STUDENT_TPC",
    label: "Student (TPC Only)",
    name: "Priya Patel",
    email: "priya.patel@dtu.ac.in",
    college: "DTU · Placements",
  },
  {
    key: "STUDENT_ACAD",
    label: "Student (Academic Only)",
    name: "Kabir Sharma",
    email: "kabir.sharma@sudhiracademy.in",
    college: "Sudhir Academy · Coding",
  },
  {
    key: "CORPORATE_OA",
    label: "Company HR (Hiring OA)",
    name: "Neha Kapoor",
    email: "hr@techsprint.io",
    college: "TechSprint · OA Only",
  },
  {
    key: "FACULTY",
    label: "Faculty & TPC",
    name: "Prof. Rajesh Sharma",
    email: "prof.sharma@nit-delhi.edu",
    college: "NIT Delhi · Both",
  },
  {
    key: "SUPER_ADMIN",
    label: "Super Admin",
    name: "Sudhir Singh",
    email: "admin@sudhirtutorials.in",
    college: "SUDHIR TUTORIALS",
  },
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get("role");
  const matched =
    DEMO_ACCOUNTS.find(
      (a) =>
        a.key === initialRole ||
        (initialRole === "ADMIN" && a.key === "SUPER_ADMIN")
    ) ?? DEMO_ACCOUNTS[0];

  const [email, setEmail] = useState(matched.email);
  const [password, setPassword] = useState("CodeSoch@2026");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || "/student");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8 lg:grid-cols-12">
      {/* Login Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm lg:col-span-7">
        <BrandLogo variant="light" />
        <h1 className="mt-7 text-2xl font-bold tracking-[-0.025em] text-slate-950">
          Sign in to CodeSoch
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your institutional credentials to access your college workspace.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Institutional Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@college.edu"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign in"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Role Selector */}
      <div className="flex flex-col justify-center lg:col-span-5">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Test Accounts
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {DEMO_ACCOUNTS.map((acc, i) => {
            const selected = email === acc.email;
            return (
              <button
                key={acc.key}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("CodeSoch@2026");
                  setError(null);
                }}
                className={`flex w-full items-center justify-between px-4 py-3.5 text-left transition ${
                  i > 0 ? "border-t border-slate-100" : ""
                } ${
                  selected
                    ? "bg-blue-50/70"
                    : "hover:bg-slate-50"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {acc.label}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {acc.college}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {acc.email}
                  </div>
                </div>
                {selected && (
                  <span className="h-2 w-2 rounded-full bg-blue-600" />
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Password for test accounts:{" "}
          <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-800">
            CodeSoch@2026
          </code>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
