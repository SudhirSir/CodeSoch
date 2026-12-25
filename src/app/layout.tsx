import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeSoch — by SUDHIR TUTORIALS",
  description:
    "College coding practice, expert mentorship, proctored assessments, placement preparation, and TPC analytics platform built by SUDHIR TUTORIALS.",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8fafc] font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
