"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Rocket } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter, SocialIconLinks } from "@/components/SiteFooter";

const PRODUCT_OPTIONS = [
  "Coding Practice IDE",
  "Proctored Exam Engine",
  "TPC Placement Suite",
  "ST Guru Ji (Doubt Solver)",
  "AI Mock Interview & Analytics",
  "Corporate Hiring Assessments",
  "Campus Mentorship & Training",
  "Multi-College Admin & RBAC",
  "General Inquiry / Careers",
];

function ContactFormInner() {
  const params = useSearchParams();
  const initialTopic = params.get("topic") ?? "Proctored Exam Engine";
  const initialRole = params.get("role") ?? "";

  const [actionType, setActionType] = useState<"CONTACT" | "DEPLOY">("CONTACT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [batchSize, setBatchSize] = useState("");
  const [product, setProduct] = useState(
    PRODUCT_OPTIONS.includes(initialTopic) ? initialTopic : PRODUCT_OPTIONS[0]
  );
  const [message, setMessage] = useState(
    initialRole ? `Applying for: ${initialRole}\n\n` : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product,
          actionType,
          name,
          email,
          phone,
          organization: organization || "Independent",
          batchSize,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send message.");
      } else {
        setSubmittedId(data.inquiryId);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
          Contact Us
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-[-0.03em] text-slate-950">
          Talk with SUDHIR TUTORIALS.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          Whether you want to deploy CodeSoch at your college, run corporate
          hiring assessments, or book industry trainers for your batches — every
          request goes directly to our Admin team.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Structured Contact Info Cards */}
        <div className="space-y-4 lg:col-span-5">
          {[
            {
              icon: Phone,
              title: "Phone / Campus Desk",
              value: "+91 99142 87998",
              href: "tel:+919914287998",
              note: "Direct call for demos & partnerships",
            },
            {
              icon: Mail,
              title: "Email",
              value: "contact@sudhirtutorials.me",
              href: "mailto:contact@sudhirtutorials.me",
              note: "We respond within 1 business day",
            },
            {
              icon: MapPin,
              title: "Location",
              value: "Ludhiana, Punjab, India",
              note: "On-campus training across India",
            },
            {
              icon: Clock,
              title: "Support Hours",
              value: "Mon – Sat · 10:00 AM – 7:00 PM IST",
              note: "Extended support during live exams",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {item.title}
                  </div>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="mt-0.5 block text-sm font-semibold text-slate-950 hover:text-blue-600"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <div className="mt-0.5 text-sm font-semibold text-slate-950">
                      {item.value}
                    </div>
                  )}
                  <div className="text-xs text-slate-500">{item.note}</div>
                </div>
              </div>
            );
          })}

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Follow SUDHIR TUTORIALS
            </div>
            <SocialIconLinks showHandle />
          </div>
        </div>

        {/* Structured Request Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-7">
          {submittedId ? (
            <div className="py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-950">
                Request received in Admin Portal
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Thank you for contacting <strong>SUDHIR TUTORIALS</strong>. Our
                team will get back to you shortly.
              </p>
              <div className="mt-3 inline-block rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">
                Reference ID: {submittedId}
              </div>
              <div className="mt-6">
                <button
                  onClick={() => {
                    setSubmittedId(null);
                    setMessage("");
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Toggle */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setActionType("CONTACT")}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    actionType === "CONTACT"
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  General / Sales Inquiry
                </button>
                <button
                  type="button"
                  onClick={() => setActionType("DEPLOY")}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                    actionType === "DEPLOY"
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <Rocket className="h-3.5 w-3.5" />
                  Request Deployment
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    College / Company *
                  </label>
                  <input
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="e.g., NIT Delhi"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Product / Service *
                  </label>
                  <select
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  >
                    {PRODUCT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Estimated Batch / Applicants
                  </label>
                  <input
                    value={batchSize}
                    onChange={(e) => setBatchSize(e.target.value)}
                    placeholder="e.g., 800 students"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Message / Requirements *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your exam dates, placement training goals, or hiring assessment requirements..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting
                  ? "Submitting..."
                  : actionType === "DEPLOY"
                  ? "Submit Deployment Request"
                  : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader activePath="/contact" />
      <main className="bg-[#f8fafc]">
        <Suspense fallback={<div className="p-16 text-center text-sm text-slate-500">Loading...</div>}>
          <ContactFormInner />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
