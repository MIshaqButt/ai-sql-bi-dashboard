import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI SQL BI Dashboard — Natural-Language CSV Analytics",
  description:
    "Upload any CSV, ask questions in plain English, and get auto-generated SQL, interactive charts, KPIs, and 1-click CSV export.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
