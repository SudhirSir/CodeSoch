import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getHomePathForRole,
  SESSION_COOKIE_NAME,
  signSession,
  verifyPassword,
} from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rl = checkRateLimit(`login:${ip}:${email}`, 12, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Your account has been suspended. Contact your college admin." },
        { status: 403 }
      );
    }

    const college = db.colleges.find((c) => c.id === user.collegeId);
    const collegeName = college
      ? college.name
      : "SUDHIR TUTORIALS (Global)";
    const enabledModules =
      user.role === "SUPER_ADMIN"
        ? (["ACADEMIC", "TPC", "CORPORATE_OA"] as const)
        : (college?.enabledModules ?? ["ACADEMIC", "TPC"]);

    const studentHasBoth =
      user.role === "STUDENT" &&
      enabledModules.includes("ACADEMIC") &&
      enabledModules.includes("TPC");

    let activePortal: "ACADEMIC" | "TPC" | "CORPORATE_OA" | undefined;
    let redirectTo: string;

    if (studentHasBoth) {
      activePortal = undefined;
      redirectTo = "/select-portal";
    } else if (user.role === "STUDENT") {
      activePortal = enabledModules.includes("TPC") ? "TPC" : "ACADEMIC";
      redirectTo =
        activePortal === "TPC" ? "/student/tpc" : "/student/academic";
    } else {
      activePortal = enabledModules[0];
      redirectTo = getHomePathForRole(user.role, [...enabledModules]);
    }

    const sid = crypto.randomBytes(8).toString("hex");
    const token = signSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      collegeId: user.collegeId,
      collegeName,
      enabledModules: [...enabledModules],
      activePortal,
      sid,
    });

    updateDb((state) => {
      const target = state.users.find((u) => u.id === user.id);
      if (target) {
        target.lastLoginAt = new Date().toISOString();
        target.activeSessionId = sid;
        target.lastLoginIp = ip;
      }
      addAuditLog(state, {
        collegeId: user.collegeId,
        userId: user.id,
        userName: user.name,
        action: "USER_LOGIN",
        entity: "User",
        entityId: user.id,
        details: `Signed in as ${user.role}.`,
      });
    });

    const response = NextResponse.json({
      user: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        collegeId: user.collegeId,
        collegeName,
        enabledModules: [...enabledModules],
        activePortal,
      },
      requiresPortalChoice: studentHasBoth,
      redirectTo,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.FORCE_SECURE_COOKIE === "true",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process login request." },
      { status: 500 }
    );
  }
}
