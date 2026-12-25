import { NextResponse } from "next/server";
import { z } from "zod";
import { assertTenantAccess, getSession, hasRole } from "@/lib/auth";
import { createUserRecord, getDb, toPublicUser } from "@/lib/store";

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100).default("CodeSoch@2026"),
  role: z.enum(["COLLEGE_ADMIN", "FACULTY", "STUDENT"]),
  collegeId: z.string().min(1),
  rollNumber: z.string().optional(),
  department: z.string().optional(),
  semester: z.number().int().min(1).max(10).optional(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const roleFilter = url.searchParams.get("role");
  const collegeFilter = url.searchParams.get("collegeId");

  const db = getDb();
  let users = db.users;

  if (session.role !== "SUPER_ADMIN") {
    users = users.filter((u) => u.collegeId === session.collegeId);
  } else if (collegeFilter) {
    users = users.filter((u) => u.collegeId === collegeFilter);
  }

  if (roleFilter) {
    users = users.filter((u) => u.role === roleFilter);
  }

  return NextResponse.json({
    users: users.map((u) => toPublicUser(u, db.colleges)),
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json(
      { error: "Only Admins can provision new users." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse({
      ...body,
      semester: body.semester ? Number(body.semester) : undefined,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid user fields.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    if (!assertTenantAccess(session, parsed.data.collegeId)) {
      return NextResponse.json(
        { error: "You cannot create users outside your assigned college." },
        { status: 403 }
      );
    }

    const db = getDb();
    if (
      db.users.some(
        (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: "A user with that email already exists." },
        { status: 409 }
      );
    }

    const user = createUserRecord({
      ...parsed.data,
      actorId: session.userId,
      actorName: session.name,
    });

    return NextResponse.json(
      { user: toPublicUser(user, db.colleges) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create user." },
      { status: 500 }
    );
  }
}
