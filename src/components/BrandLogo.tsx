import Link from "next/link";

/**
 * Custom geometric brand mark for CodeSoch ("Code" + "Soch"/Thinking).
 * Clean vector monogram built with sharp architectural strokes:
 * angled code brackets framing a balanced central node/cursor bar.
 */
export function CodeSochMark({
  className = "h-8 w-8",
  variant = "dark",
}: {
  className?: string;
  variant?: "dark" | "light";
}) {
  const bg = variant === "dark" ? "#0f172a" : "#ffffff";
  const strokeMain = variant === "dark" ? "#ffffff" : "#0f172a";
  const accent = "#2563eb";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill={bg} />
      {/* Left code bracket */}
      <path
        d="M15.2 13.5L9.5 20L15.2 26.5"
        stroke={strokeMain}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right code bracket */}
      <path
        d="M24.8 13.5L30.5 20L24.8 26.5"
        stroke={strokeMain}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Forward slash / thought spark */}
      <path
        d="M21.8 11.5L18.2 28.5"
        stroke={accent}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="21.8" cy="11.5" r="2.2" fill={accent} />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  compact = false,
  variant = "light",
}: {
  href?: string;
  compact?: boolean;
  variant?: "light" | "dark";
}) {
  const titleColor = variant === "light" ? "text-slate-900" : "text-white";
  const subColor = variant === "light" ? "text-slate-500" : "text-slate-400";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <CodeSochMark
        className="h-9 w-9 shrink-0"
        variant={variant === "light" ? "dark" : "light"}
      />
      <div className="leading-none">
        <div
          className={`text-[17px] font-bold tracking-[-0.03em] ${titleColor}`}
        >
          Code<span className="text-blue-600">Soch</span>
        </div>
        {!compact && (
          <div
            className={`mt-0.5 text-[10px] font-semibold tracking-[0.06em] ${subColor}`}
          >
            by SUDHIR TUTORIALS
          </div>
        )}
      </div>
    </Link>
  );
}
