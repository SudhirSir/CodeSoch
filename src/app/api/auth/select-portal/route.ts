import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, SESSION_COOKIE_NAME, signSession } from "@/lib/auth";

const selectSchema = z.object({
  portal: z.enum(["ACADEMIC", "TPC"]),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = selectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid portal choice." }, { status: 400 });
    }

    const portal = parsed.data.portal;
    const enabled = session.enabledModules ?? [];
    if (session.role !== "SUPER_ADMIN" && !enabled.includes(portal)) {
      return NextResponse.json(
        { error: `Your college has not enabled the ${portal} portal.` },
        { status: 403 }
      );
    }

    const token = signSession({
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      collegeId: session.collegeId,
      collegeName: session.collegeName,
      enabledModules: enabled,
      activePortal: portal,
    });
    const response = NextResponse.json({
      activePortal: portal,
      redirectTo: portal === "TPC" ? "/student/tpc" : "/student/academic",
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
      { error: "Unable to switch portal." },
      { status: 500 }
    );
  }
}
