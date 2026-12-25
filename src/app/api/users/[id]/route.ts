import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertTenantAccess,
  getSession,
  hashPassword,
  hasRole,
} from "@/lib/auth";
import { addAuditLog, getDb, toPublicUser, updateDb } from "@/lib/store";

const patchUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  email: z.string().email().optional(),
  role: z.enum(["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY", "STUDENT"]).optional(),
  collegeId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(6).max(100).optional(),
  phone: z.string().max(30).optional(),
  gender: z.string().max(20).optional(),
  dob: z.string().max(20).optional(),
  address: z.string().max(300).optional(),
  rollNumber: z.string().max(40).optional(),
  fatherName: z.string().max(120).optional(),
  course: z.string().max(60).optional(),
  department: z.string().max(80).optional(),
  batch: z.string().max(30).optional(),
  semester: z.number().int().min(1).max(10).nullable().optional(),
  cgpa: z.string().max(10).optional(),
  employeeId: z.string().max(40).optional(),
  designation: z.string().max(80).optional(),
  qualification: z.string().max(100).optional(),
  specialization: z.string().max(120).optional(),
  joiningDate: z.string().max(30).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const db = getDb();
  const target = db.users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const isSuper = session.role === "SUPER_ADMIN";
  if (!isSuper) {
    if (!assertTenantAccess(session, target.collegeId)) {
      return NextResponse.json(
        { error: "You can only edit users in your own college." },
        { status: 403 }
      );
    }
    if (target.role === "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "College Admins cannot modify Super Admin accounts." },
        { status: 403 }
      );
    }
  }

  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse({
      ...body,
      semester:
        body.semester === "" || body.semester === undefined || body.semester === null
          ? undefined
          : Number(body.semester),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile data.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (!isSuper && d.role === "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only Super Admins can assign SUPER_ADMIN role." },
        { status: 403 }
      );
    }

    if (
      d.email &&
      db.users.some(
        (u) => u.id !== id && u.email.toLowerCase() === d.email!.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: "Another user already uses that email." },
        { status: 409 }
      );
    }

    let updatedUser = null;
    updateDb((state) => {
      const user = state.users.find((u) => u.id === id);
      if (!user) return;

      if (d.name !== undefined) user.name = d.name.trim();
      if (d.email !== undefined) user.email = d.email.trim().toLowerCase();
      if (d.role !== undefined && (isSuper || d.role !== "SUPER_ADMIN")) {
        user.role = d.role;
      }
      if (isSuper && d.collegeId !== undefined) {
        user.collegeId = d.collegeId || null;
      }
      if (d.isActive !== undefined) user.isActive = d.isActive;
      if (d.newPassword) user.passwordHash = hashPassword(d.newPassword);

      const fields = [
        "phone",
        "gender",
        "dob",
        "address",
        "rollNumber",
        "fatherName",
        "course",
        "department",
        "batch",
        "cgpa",
        "employeeId",
        "designation",
        "qualification",
        "specialization",
        "joiningDate",
      ] as const;
      for (const f of fields) {
        if (d[f] !== undefined) user[f] = d[f];
      }
      if (d.semester !== undefined) {
        user.semester = d.semester ?? undefined;
      }

      addAuditLog(state, {
        collegeId: user.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "USER_PROFILE_UPDATED",
        entity: "User",
        entityId: user.id,
        details: `Updated profile for ${user.name} (${user.role}, ${user.email}).`,
      });
      updatedUser = toPublicUser(user, state.colleges);
    });

    return NextResponse.json({ user: updatedUser });
  } catch {
    return NextResponse.json(
      { error: "Failed to update user profile." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === session.userId) {
    return NextResponse.json(
      { error: "You cannot delete your own active account." },
      { status: 400 }
    );
  }

  const db = getDb();
  const target = db.users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (session.role !== "SUPER_ADMIN") {
    if (
      !assertTenantAccess(session, target.collegeId) ||
      target.role === "SUPER_ADMIN" ||
      target.role === "COLLEGE_ADMIN"
    ) {
      return NextResponse.json(
        { error: "You do not have permission to delete this user." },
        { status: 403 }
      );
    }
  }

  updateDb((state) => {
    state.users = state.users.filter((u) => u.id !== id);
    addAuditLog(state, {
      collegeId: target.collegeId,
      userId: session.userId,
      userName: session.name,
      action: "USER_DELETED",
      entity: "User",
      entityId: id,
      details: `Removed ${target.role} account '${target.name}' (${target.email}).`,
    });
  });

  return NextResponse.json({ ok: true });
}
