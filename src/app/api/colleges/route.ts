import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { createCollegeRecord, getDb, updateDb, addAuditLog } from "@/lib/store";

const createCollegeSchema = z.object({
  name: z.string().min(3).max(120),
  slug: z.string().min(2).max(60),
  domain: z.string().min(4).max(100),
  city: z.string().min(2).max(80).default("India"),
  plan: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]).default("ENTERPRISE"),
  enabledModules: z
    .array(z.enum(["ACADEMIC", "TPC", "CORPORATE_OA"]))
    .min(1)
    .default(["ACADEMIC", "TPC"]),
  maxStudents: z.number().int().min(100).max(100000).default(5000),
  ssoEnabled: z.boolean().default(false),
});

const patchModulesSchema = z.object({
  collegeId: z.string().min(1),
  enabledModules: z
    .array(z.enum(["ACADEMIC", "TPC", "CORPORATE_OA"]))
    .min(1),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const colleges =
    session.role === "SUPER_ADMIN"
      ? db.colleges
      : db.colleges.filter((c) => c.id === session.collegeId);

  return NextResponse.json({ colleges });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN"])) {
    return NextResponse.json(
      { error: "Only Super Admins can onboard new colleges." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createCollegeSchema.safeParse({
      ...body,
      maxStudents: Number(body.maxStudents ?? 5000),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid college onboarding fields.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const db = getDb();
    if (
      db.colleges.some(
        (c) =>
          c.slug === parsed.data.slug.toLowerCase() ||
          c.domain === parsed.data.domain.toLowerCase()
      )
    ) {
      return NextResponse.json(
        { error: "A college with that slug or domain already exists." },
        { status: 409 }
      );
    }

    const college = createCollegeRecord({
      ...parsed.data,
      actorId: session.userId,
      actorName: session.name,
    });

    return NextResponse.json({ college }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to onboard college." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN"])) {
    return NextResponse.json(
      { error: "Only Super Admins can change tenant module entitlements." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = patchModulesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Select at least one module." },
        { status: 400 }
      );
    }

    let updated = null;
    updateDb((db) => {
      const target = db.colleges.find((c) => c.id === parsed.data.collegeId);
      if (!target) return;
      target.enabledModules = parsed.data.enabledModules;
      updated = { ...target };
      addAuditLog(db, {
        collegeId: target.id,
        userId: session.userId,
        userName: session.name,
        action: "TENANT_MODULES_UPDATED",
        entity: "College",
        entityId: target.id,
        details: `Updated modules for '${target.name}' → ${target.enabledModules.join(", ")}.`,
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
    }
    return NextResponse.json({ college: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update modules." },
      { status: 500 }
    );
  }
}
