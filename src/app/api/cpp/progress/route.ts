import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getDb, updateDb } from "@/lib/store";

function computeUnlockedUnits(
  completed: number[],
  settings: {
    sequentialLock: boolean;
    adminUnlockedUnits: number[];
    adminLockedUnits: number[];
  }
): number[] {
  const unlocked = new Set<number>();
  for (let u = 1; u <= 6; u++) {
    if (settings.adminLockedUnits.includes(u)) continue;
    if (!settings.sequentialLock || settings.adminUnlockedUnits.includes(u)) {
      unlocked.add(u);
      continue;
    }
    if (u === 1 || completed.includes(u - 1)) {
      unlocked.add(u);
    }
  }
  return Array.from(unlocked).sort((a, b) => a - b);
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const completed = db.cppCompletedUnits?.[session.userId] ?? [];
  const settings = db.cppSettings ?? {
    sequentialLock: true,
    adminUnlockedUnits: [1],
    adminLockedUnits: [],
  };
  return NextResponse.json({
    completedUnits: completed,
    unlockedUnits: computeUnlockedUnits(completed, settings),
    settings,
  });
}

const completeSchema = z.object({
  unitNumber: z.number().int().min(1).max(6),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = completeSchema.safeParse({ unitNumber: Number(body.unitNumber) });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid unit number." }, { status: 400 });
  }

  let completed: number[] = [];
  let settings = {
    sequentialLock: true,
    adminUnlockedUnits: [1],
    adminLockedUnits: [] as number[],
  };

  updateDb((db) => {
    if (!db.cppCompletedUnits) db.cppCompletedUnits = {};
    const curr = new Set(db.cppCompletedUnits[session.userId] ?? []);
    curr.add(parsed.data.unitNumber);
    completed = Array.from(curr).sort((a, b) => a - b);
    db.cppCompletedUnits[session.userId] = completed;
    settings = db.cppSettings ?? settings;
  });

  return NextResponse.json({
    completedUnits: completed,
    unlockedUnits: computeUnlockedUnits(completed, settings),
    settings,
  });
}
