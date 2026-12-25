import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";

const patchSchema = z.object({
  sequentialLock: z.boolean().optional(),
  unitNumber: z.number().int().min(1).max(6).optional(),
  action: z.enum(["UNLOCK", "LOCK", "AUTO"]).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const db = getDb();
  return NextResponse.json({
    settings: db.cppSettings ?? {
      sequentialLock: true,
      adminUnlockedUnits: [1],
      adminLockedUnits: [],
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lock update." }, { status: 400 });
  }

  let updated = {
    sequentialLock: true,
    adminUnlockedUnits: [1] as number[],
    adminLockedUnits: [] as number[],
  };

  updateDb((db) => {
    if (!db.cppSettings) {
      db.cppSettings = {
        sequentialLock: true,
        adminUnlockedUnits: [1],
        adminLockedUnits: [],
      };
    }
    const s = db.cppSettings;
    if (typeof parsed.data.sequentialLock === "boolean") {
      s.sequentialLock = parsed.data.sequentialLock;
    }
    if (parsed.data.unitNumber && parsed.data.action) {
      const u = parsed.data.unitNumber;
      s.adminUnlockedUnits = s.adminUnlockedUnits.filter((x) => x !== u);
      s.adminLockedUnits = s.adminLockedUnits.filter((x) => x !== u);
      if (parsed.data.action === "UNLOCK") s.adminUnlockedUnits.push(u);
      if (parsed.data.action === "LOCK") s.adminLockedUnits.push(u);
    }
    updated = { ...s };
    addAuditLog(db, {
      collegeId: session.collegeId,
      userId: session.userId,
      userName: session.name,
      action: "CPP_UNIT_LOCK_UPDATED",
      entity: "CppCourse",
      details: parsed.data.unitNumber
        ? `Set Unit ${parsed.data.unitNumber} → ${parsed.data.action}.`
        : `Toggled sequential lock → ${s.sequentialLock ? "ON" : "OFF"}.`,
    });
  });

  return NextResponse.json({ settings: updated });
}
