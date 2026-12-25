import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import type { OaInvite } from "@/lib/types";

const createInviteSchema = z.object({
  examId: z.string().min(1),
  candidateName: z.string().min(2).max(120),
  candidateEmail: z.string().email(),
  candidatePhone: z.string().max(30).optional(),
});

const patchInviteSchema = z.object({
  id: z.string().min(1),
  shortlistStatus: z.enum(["PENDING", "SHORTLISTED", "REJECTED"]),
});

export async function GET() {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const invites = (db.oaInvites ?? []).filter(
    (inv) =>
      session.role === "SUPER_ADMIN" || inv.collegeId === session.collegeId
  );

  return NextResponse.json({ invites });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createInviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter valid candidate details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const exam = db.exams.find((e) => e.id === parsed.data.examId);
    if (!exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    const invite: OaInvite = {
      id: `oai_${crypto.randomBytes(5).toString("hex")}`,
      token: `oa_${crypto.randomBytes(8).toString("hex")}`,
      examId: exam.id,
      collegeId: exam.collegeId,
      candidateName: parsed.data.candidateName.trim(),
      candidateEmail: parsed.data.candidateEmail.trim().toLowerCase(),
      candidatePhone: parsed.data.candidatePhone?.trim(),
      status: "INVITED",
      shortlistStatus: "PENDING",
      score: 0,
      maxScore: exam.problemIds.length * 50,
      strikes: 0,
      riskScore: 0,
      solvedProblemIds: [],
      createdAt: new Date().toISOString(),
    };

    updateDb((state) => {
      if (!Array.isArray(state.oaInvites)) state.oaInvites = [];
      state.oaInvites.unshift(invite);
      addAuditLog(state, {
        collegeId: exam.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "OA_INVITE_CREATED",
        entity: "OaInvite",
        entityId: invite.id,
        details: `Generated unique OA link for ${invite.candidateName} (${invite.candidateEmail}) → '${exam.title}'.`,
      });
    });

    return NextResponse.json(
      { invite, path: `/oa/take/${invite.token}` },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create candidate invite." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN", "FACULTY"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = patchInviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid shortlist update." }, { status: 400 });
    }

    let updated: OaInvite | null = null;
    updateDb((state) => {
      const target = (state.oaInvites ?? []).find((i) => i.id === parsed.data.id);
      if (!target) return;
      if (
        session.role !== "SUPER_ADMIN" &&
        target.collegeId !== session.collegeId
      ) {
        return;
      }
      target.shortlistStatus = parsed.data.shortlistStatus;
      updated = { ...target };
      addAuditLog(state, {
        collegeId: target.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "OA_SHORTLIST_UPDATED",
        entity: "OaInvite",
        entityId: target.id,
        details: `Marked ${target.candidateName} as ${target.shortlistStatus}.`,
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "Invite not found." }, { status: 404 });
    }
    return NextResponse.json({ invite: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update shortlist status." },
      { status: 500 }
    );
  }
}
