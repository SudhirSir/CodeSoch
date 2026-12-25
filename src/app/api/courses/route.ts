import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import type { Course } from "@/lib/types";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const completed = db.completedLessons[session.userId] ?? [];

  // Scope courses to student's assigned college/TPC (Super Admin sees all)
  const courses =
    session.role === "SUPER_ADMIN"
      ? db.courses
      : db.courses.filter((c) => {
          const assigned = c.assignedCollegeIds ?? [];
          if (assigned.length === 0 && !c.collegeId) return true; // global
          if (session.collegeId && c.collegeId === session.collegeId) return true;
          return session.collegeId ? assigned.includes(session.collegeId) : false;
        });

  return NextResponse.json({
    courses,
    completedLessonIds: completed,
  });
}

const toggleSchema = z.object({
  lessonId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();

  // If creating a new course (Admin / Faculty)
  if (body.action === "CREATE_COURSE") {
    if (!hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const schema = z.object({
      title: z.string().min(3).max(120),
      description: z.string().min(5).max(500),
      level: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Intermediate"),
      durationHrs: z.number().int().min(1).max(200).default(16),
      assignedCollegeIds: z.array(z.string()).default([]),
      lessonTitle: z.string().min(2).max(120).default("Introduction & Study Material"),
      lessonContent: z.string().min(5).max(5000).default("Study notes and guided problems."),
    });
    const parsed = schema.safeParse({
      ...body,
      durationHrs: Number(body.durationHrs ?? 16),
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid course details." }, { status: 400 });
    }

    const courseId = `crs_${crypto.randomBytes(5).toString("hex")}`;
    const created: Course = {
      id: courseId,
      collegeId: session.role === "SUPER_ADMIN" ? null : session.collegeId,
      assignedCollegeIds:
        parsed.data.assignedCollegeIds.length > 0
          ? parsed.data.assignedCollegeIds
          : session.collegeId
          ? [session.collegeId]
          : [],
      title: parsed.data.title,
      slug: parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: parsed.data.description,
      level: parsed.data.level,
      durationHrs: parsed.data.durationHrs,
      lessons: [
        {
          id: `les_${crypto.randomBytes(4).toString("hex")}`,
          courseId,
          title: parsed.data.lessonTitle,
          orderIndex: 1,
          durationMin: 20,
          contentMd: parsed.data.lessonContent,
          starterCode: "// Practice code for this lesson\nconsole.log('Ready!');\n",
        },
      ],
    };

    updateDb((db) => {
      db.courses.unshift(created);
      addAuditLog(db, {
        collegeId: created.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "COURSE_CREATED",
        entity: "Course",
        entityId: created.id,
        details: `Created course '${created.title}' assigned to ${
          created.assignedCollegeIds?.length
            ? created.assignedCollegeIds.join(", ")
            : "all colleges"
        }.`,
      });
    });

    return NextResponse.json({ course: created }, { status: 201 });
  }

  // Otherwise toggle lesson completion
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lessonId." }, { status: 400 });
  }

  let completed: string[] = [];
  updateDb((db) => {
    const existing = new Set(db.completedLessons[session.userId] ?? []);
    if (existing.has(parsed.data.lessonId)) {
      existing.delete(parsed.data.lessonId);
    } else {
      existing.add(parsed.data.lessonId);
    }
    completed = Array.from(existing);
    db.completedLessons[session.userId] = completed;
  });

  return NextResponse.json({ completedLessonIds: completed });
}
