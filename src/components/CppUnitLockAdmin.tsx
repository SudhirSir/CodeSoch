"use client";

import { useState } from "react";
import { Lock, Unlock } from "lucide-react";
import type { CppCourseSettings } from "@/lib/types";

const UNIT_TITLES = [
  "Unit I — C++ Basics & Functions",
  "Unit II — Pointers, Arrays & Strings",
  "Unit III — Files, Constructors & Destructors",
  "Unit IV — Operator Overloading & Inheritance",
  "Unit V — Dynamic Memory & Polymorphism",
  "Unit VI — Exceptions, Templates & STL",
];

export function CppUnitLockAdmin({
  initialSettings,
}: {
  initialSettings: CppCourseSettings;
}) {
  const [settings, setSettings] = useState<CppCourseSettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  const update = async (payload: {
    sequentialLock?: boolean;
    unitNumber?: number;
    action?: "UNLOCK" | "LOCK" | "AUTO";
  }) => {
    setSaving(true);
    try {
      const res = await fetch("/api/cpp/admin-lock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.settings) setSettings(data.settings);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-blue-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Admin Override · C++ OOP Course (6 Units)
          </div>
          <h2 className="mt-0.5 text-lg font-bold text-slate-950">
            Unit Lock / Unlock Controls
          </h2>
          <p className="text-xs text-slate-500">
            Students unlock Units I → VI sequentially by default, or you can
            manually lock/unlock any unit below.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => update({ sequentialLock: !settings.sequentialLock })}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            settings.sequentialLock
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-700"
          }`}
        >
          {settings.sequentialLock ? (
            <>
              <Lock className="h-3.5 w-3.5" /> Sequential Lock: ON
            </>
          ) : (
            <>
              <Unlock className="h-3.5 w-3.5" /> Sequential Lock: OFF (All Open)
            </>
          )}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {UNIT_TITLES.map((title, idx) => {
          const num = idx + 1;
          const isForceUnlocked = settings.adminUnlockedUnits.includes(num);
          const isForceLocked = settings.adminLockedUnits.includes(num);
          const mode = isForceLocked
            ? "LOCK"
            : isForceUnlocked
            ? "UNLOCK"
            : "AUTO";

          return (
            <div
              key={num}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#f8fafc] p-4"
            >
              <div className="text-xs font-bold text-slate-900">{title}</div>
              <div className="mt-3 flex gap-1.5">
                {(["AUTO", "UNLOCK", "LOCK"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={saving}
                    onClick={() => update({ unitNumber: num, action: m })}
                    className={`flex-1 rounded-md border py-1 text-[10px] font-bold transition ${
                      mode === m
                        ? m === "UNLOCK"
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : m === "LOCK"
                          ? "border-red-600 bg-red-600 text-white"
                          : "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
