"use client";

import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeftRight,
  LogOut,
  BookOpen,
  Code2,
  ShieldAlert,
  Building2,
  LayoutDashboard,
  BrainCircuit,
  Mic,
  BarChart3,
  Briefcase,
  MessageSquareText,
  FileCheck2,
  Terminal,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { Role, TenantModule } from "@/lib/types";

interface PortalNavProps {
  userName: string;
  role: Role;
  collegeName: string;
  enabledModules?: TenantModule[];
  activePortal?: TenantModule;
}

export function PortalNav({
  userName,
  role,
  collegeName,
  enabledModules = ["ACADEMIC", "TPC"],
  activePortal,
}: PortalNavProps) {
  const router = useRouter();
  const pathname = usePathname();

  const hasAcademic =
    role === "SUPER_ADMIN" || enabledModules.includes("ACADEMIC");
  const hasTpc = role === "SUPER_ADMIN" || enabledModules.includes("TPC");
  const hasOa =
    role === "SUPER_ADMIN" || enabledModules.includes("CORPORATE_OA");
  const studentHasBoth = role === "STUDENT" && hasAcademic && hasTpc;

  // Determine the strictly active student portal (never mix Academic + TPC)
  const inferredStudentPortal: TenantModule =
    activePortal ??
    (pathname.startsWith("/student/prep") ||
    pathname.startsWith("/student/interview") ||
    pathname.startsWith("/student/analytics") ||
    pathname.startsWith("/student/tpc")
      ? "TPC"
      : "ACADEMIC");

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleSwitchPortal = async (target: "ACADEMIC" | "TPC") => {
    const res = await fetch("/api/auth/select-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: target }),
    });
    const data = await res.json();
    if (res.ok && data.redirectTo) {
      router.push(data.redirectTo);
      router.refresh();
    }
  };

  let navItems: { href: string; label: string; icon: typeof LayoutDashboard }[] =
    [];

  if (role === "STUDENT") {
    if (inferredStudentPortal === "TPC") {
      navItems = [
        { href: "/student/tpc", label: "TPC Home", icon: LayoutDashboard },
        { href: "/student/practice", label: "SDE Sheet", icon: Code2 },
        { href: "/student/prep", label: "TPC Tests", icon: BrainCircuit },
        { href: "/student/interview", label: "AI Interview", icon: Mic },
        { href: "/student/analytics", label: "AI Coach", icon: BarChart3 },
      ];
    } else {
      navItems = [
        {
          href: "/student/academic",
          label: "Academic Home",
          icon: LayoutDashboard,
        },
        { href: "/student/cpp", label: "C++ Course", icon: BookOpen },
        { href: "/student/practice", label: "Coding IDE", icon: Code2 },
        { href: "/student/compiler", label: "Compiler", icon: Terminal },
        { href: "/student/learn", label: "Notes", icon: BookOpen },
        { href: "/student/guru", label: "ST Guru Ji", icon: MessageSquareText },
      ];
    }
  } else if (role === "FACULTY") {
    if (hasAcademic) {
      navItems.push({
        href: "/faculty",
        label: "Academic Exams",
        icon: ShieldAlert,
      });
    }
    if (hasTpc) {
      navItems.push({ href: "/tpc", label: "TPC Portal", icon: Briefcase });
    }
    if (hasOa) {
      navItems.push({
        href: "/oa",
        label: "Hiring OA Console",
        icon: FileCheck2,
      });
    }
    if (hasAcademic) {
      navItems.push({
        href: "/student/practice",
        label: "Problem Bank",
        icon: Code2,
      });
    }
  } else {
    navItems.push({
      href: "/admin",
      label: "Tenants & RBAC",
      icon: Building2,
    });
    if (hasAcademic) {
      navItems.push({
        href: "/faculty",
        label: "Academic Exams",
        icon: ShieldAlert,
      });
    }
    if (hasTpc) {
      navItems.push({ href: "/tpc", label: "TPC Portal", icon: Briefcase });
    }
    if (hasOa) {
      navItems.push({ href: "/oa", label: "Hiring OA", icon: FileCheck2 });
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLogo href={navItems[0]?.href ?? "/"} variant="light" />
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/student/academic" &&
                  item.href !== "/student/tpc" &&
                  item.href !== "/faculty" &&
                  item.href !== "/admin" &&
                  item.href !== "/tpc" &&
                  item.href !== "/oa" &&
                  pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12px] font-medium transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {studentHasBoth && (
            <button
              onClick={() =>
                handleSwitchPortal(
                  inferredStudentPortal === "TPC" ? "ACADEMIC" : "TPC"
                )
              }
              className="hidden items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100 sm:inline-flex"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Switch to{" "}
              {inferredStudentPortal === "TPC" ? "Academic" : "TPC"}
            </button>
          )}
          <div className="hidden text-right sm:block">
            <div className="flex items-center justify-end gap-2">
              <span className="text-[13px] font-semibold text-slate-900">
                {userName}
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                {role === "STUDENT"
                  ? inferredStudentPortal
                  : role.replace("_", " ")}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">{collegeName}</div>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
