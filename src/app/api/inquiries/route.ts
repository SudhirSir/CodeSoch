import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSession, hasRole } from "@/lib/auth";
import { addAuditLog, getDb, updateDb } from "@/lib/store";
import type { ServiceInquiry } from "@/lib/types";

const createInquirySchema = z.object({
  product: z.string().min(2).max(120),
  actionType: z.enum(["DEPLOY", "CONTACT"]).default("CONTACT"),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(6).max(25).default(""),
  organization: z.string().min(2).max(140),
  batchSize: z.string().max(60).optional(),
  message: z.string().min(3).max(1500),
});

const patchInquirySchema = z.object({
  id: z.string().min(1),
  status: z.enum([
    "NEW",
    "CONTACTED",
    "DEMO_SCHEDULED",
    "DEPLOYED",
    "CLOSED",
  ]),
  notes: z.string().max(1000).optional(),
});

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const statusFilter = url.searchParams.get("status");
  const productFilter = url.searchParams.get("product");

  const db = getDb();
  let inquiries = db.inquiries ?? [];

  if (statusFilter && statusFilter !== "ALL") {
    inquiries = inquiries.filter((i) => i.status === statusFilter);
  }
  if (productFilter && productFilter !== "ALL") {
    inquiries = inquiries.filter((i) => i.product === productFilter);
  }

  return NextResponse.json({ inquiries });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out all required fields properly." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const created: ServiceInquiry = {
      id: `inq_${crypto.randomBytes(5).toString("hex")}`,
      product: parsed.data.product,
      actionType: parsed.data.actionType,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      organization: parsed.data.organization,
      batchSize: parsed.data.batchSize,
      message: parsed.data.message,
      status: "NEW",
      createdAt: now,
      updatedAt: now,
    };

    updateDb((db) => {
      if (!Array.isArray(db.inquiries)) db.inquiries = [];
      db.inquiries.unshift(created);
      addAuditLog(db, {
        collegeId: null,
        userId: null,
        userName: created.name,
        action:
          created.actionType === "DEPLOY"
            ? "PRODUCT_DEPLOY_REQUEST"
            : "PRODUCT_CONTACT_INQUIRY",
        entity: "ServiceInquiry",
        entityId: created.id,
        details: `[${created.product}] ${created.organization} (${created.email}${
          created.phone ? `, ${created.phone}` : ""
        })`,
      });
    });

    return NextResponse.json({ inquiry: created, inquiryId: created.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not submit your request. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !hasRole(session, ["SUPER_ADMIN", "COLLEGE_ADMIN"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = patchInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid inquiry update." },
        { status: 400 }
      );
    }

    let updated: ServiceInquiry | null = null;
    updateDb((db) => {
      const target = (db.inquiries ?? []).find((i) => i.id === parsed.data.id);
      if (!target) return;
      target.status = parsed.data.status;
      if (typeof parsed.data.notes === "string") {
        target.notes = parsed.data.notes;
      }
      target.updatedAt = new Date().toISOString();
      updated = { ...target };

      addAuditLog(db, {
        collegeId: session.collegeId,
        userId: session.userId,
        userName: session.name,
        action: "INQUIRY_STATUS_UPDATED",
        entity: "ServiceInquiry",
        entityId: target.id,
        details: `Updated '${target.organization}' (${target.product}) → ${target.status}.`,
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }

    return NextResponse.json({ inquiry: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update inquiry." },
      { status: 500 }
    );
  }
}
