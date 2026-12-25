"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, Code2 } from "lucide-react";

export function PortalPickerClient({
  userName,
  collegeName,
}: {
  userName: string;
  collegeName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"ACADEMIC" | "TPC" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const choose = async (portal: "ACADEMIC" | "TPC") => {
    setError(null);
    setLoading(portal);
    try {
      const res = await fetch("/api/auth/select-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not open portal.");
        setLoading(null);
        return;
      }
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(null);
    }
  };

  return (
    <div className="w-full max-w-3xl">
      <div className="mb-8 text-center">
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
          Verified · {collegeName}
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
          Welcome, {userName.split(" ")[0]}. Choose your portal.
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your college has both Academic and TPC Placement portals enabled.
          Select where you want to continue — each portal stays completely
          separate.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => choose("ACADEMIC")}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md disabled:opacity-60"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white transition group-hover:bg-blue-600">
              <Code2 className="h-5 w-5" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-950">
              Academic Portal
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Continue to your coursework, lab coding practice, and semester
              practical exams.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li>• Coding Practice IDE</li>
              <li>• Guided DSA &amp; CS Learning Tracks</li>
              <li>• Proctored Academic Exams</li>
              <li>• ST Guru Ji Doubt Solver (locked in exams)</li>
            </ul>
          </div>
          <div className="mt-6 inline-flex items-center gap-1.5 border-t border-slate-100 pt-4 text-sm font-semibold text-blue-600">
            {loading === "ACADEMIC"
              ? "Opening Academic Portal..."
              : "Continue to Academic Portal"}
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          disabled={loading !== null}
          onClick={() => choose("TPC")}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md disabled:opacity-60"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white transition group-hover:bg-slate-900">
              <Briefcase className="h-5 w-5" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-slate-950">
              TPC Placement Portal
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Continue to dedicated campus placement preparation and AI-driven
              readiness tracking.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
              <li>• Aptitude, English &amp; Verbal Tests</li>
              <li>• OS, Networks &amp; System Design Drills</li>
              <li>• AI Mock Interview Simulator</li>
              <li>• AI Performance Coach &amp; Action Plan</li>
            </ul>
          </div>
          <div className="mt-6 inline-flex items-center gap-1.5 border-t border-slate-100 pt-4 text-sm font-semibold text-blue-600">
            {loading === "TPC"
              ? "Opening TPC Portal..."
              : "Continue to TPC Portal"}
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>
      </div>
    </div>
  );
}
