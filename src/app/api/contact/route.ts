import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { addAuditLog, updateDb } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ServiceInquiry } from "@/lib/types";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(25).optional(),
  organization: z.string().min(1).max(120).optional(),
  topic: z.string().min(2).max(80).default("General Inquiry"),
  message: z.string().min(5).max(1500),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`contact:${ip}`, 8, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again in a few minutes." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out all required fields properly." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const inquiry: ServiceInquiry = {
      id: `inq_${crypto.randomBytes(5).toString("hex")}`,
      product: parsed.data.topic,
      actionType: "CONTACT",
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone ?? "",
      organization: parsed.data.organization ?? "Independent",
      message: parsed.data.message,
      status: "NEW",
      createdAt: now,
      updatedAt: now,
    };

    updateDb((db) => {
      if (!Array.isArray(db.inquiries)) db.inquiries = [];
      db.inquiries.unshift(inquiry);
      addAuditLog(db, {
        collegeId: null,
        userId: null,
        userName: inquiry.name,
        action: "CONTACT_INQUIRY",
        entity: "ServiceInquiry",
        entityId: inquiry.id,
        details: `[${inquiry.product}] ${inquiry.email} (${inquiry.organization}): ${inquiry.message.slice(0, 120)}`,
      });
    });

    return NextResponse.json({ ok: true, inquiryId: inquiry.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not submit your message. Please try again." },
      { status: 500 }
    );
  }
}
