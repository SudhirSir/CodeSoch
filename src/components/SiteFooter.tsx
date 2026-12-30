import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const SOCIAL_LINKS = [
  {
    name: "Instagram",
    handle: "@sudhir_tutorials",
    href: "https://www.instagram.com/sudhir_tutorials",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    handle: "@sudhir_tutorials",
    href: "https://www.youtube.com/@sudhir_tutorials",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
        <polygon points="10,9.2 15.5,12 10,14.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "LinkedIn",
    handle: "@sudhir_tutorials",
    href: "https://www.linkedin.com/company/sudhir_tutorials",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5A2 2 0 1 0 5.25 7.5A2 2 0 1 0 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.08 8.22C14.28 8.22 13.36 9.21 12.88 9.93V8.5H9.5C9.54 9.46 9.5 19.5 9.5 19.5H12.88V13.36C12.88 13.02 12.91 12.69 13.01 12.45C13.28 11.78 13.89 11.09 14.92 11.09C16.27 11.09 17.06 12.12 17.06 13.63V19.5H20.44V13.02Z" />
      </svg>
    ),
  },
  {
    name: "X",
    handle: "@sudhir_tutorials",
    href: "https://x.com/sudhir_tutorials",
    icon: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
];

export function SocialIconLinks({ showHandle = false }: { showHandle?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {SOCIAL_LINKS.map((s) => (
        <a
          key={s.name}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${s.name} — ${s.handle}`}
          title={`${s.name} (${s.handle})`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
        >
          {s.icon}
          {showHandle && <span>{s.name}</span>}
        </a>
      ))}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-[#f8fafc]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <BrandLogo variant="light" />
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Coding practice, expert industry mentorship, proctored
              assessments, ST Guru Ji doubt solving, and campus placement
              preparation built by{" "}
              <a
                href="https://www.sudhirtutorials.me"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-slate-700 transition hover:text-blue-600 hover:underline"
              >
                SUDHIR TUTORIALS
              </a>
              .
            </p>
            <div className="mt-4">
              <SocialIconLinks />
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/products" className="hover:text-slate-950">
                  Products Overview
                </Link>
              </li>
              <li>
                <Link href="/login?role=STUDENT" className="hover:text-slate-950">
                  Student Workspace
                </Link>
              </li>
              <li>
                <Link href="/login?role=FACULTY" className="hover:text-slate-950">
                  Faculty &amp; TPC Portal
                </Link>
              </li>
              <li>
                <Link href="/login?role=ADMIN" className="hover:text-slate-950">
                  College Admin &amp; RBAC
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Company
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/about" className="hover:text-slate-950">
                  About SUDHIR TUTORIALS
                </Link>
              </li>
              <li>
                <Link href="/careers" className="hover:text-slate-950">
                  Careers
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-slate-950">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-slate-950">
                  Privacy &amp; DPDP Consent
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Integrity Promise
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              ST Guru Ji helps students learn during practice only. All AI
              assistance is automatically locked on client and server during
              proctored exams and placement tests.
            </p>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Contact Us
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <a href="tel:+919914287998" className="hover:text-blue-600">
                  +91 99142 87998
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <a
                  href="mailto:contact@sudhirtutorials.me"
                  className="break-all hover:text-blue-600"
                >
                  contact@sudhirtutorials.me
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>Ludhiana, Punjab, India</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} CodeSoch by{" "}
          <a
            href="https://www.sudhirtutorials.me"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-700 transition hover:text-blue-600 hover:underline"
          >
            SUDHIR TUTORIALS
          </a>
          . All rights reserved.
        </div>
      </div>
    </footer>
  );
}
