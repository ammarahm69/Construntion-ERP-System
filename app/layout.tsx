import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./tailwind.css";
import "./globals.css";
import "./erp.css";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "BuildFlow ERP — Construction, in control",
  description: "A clear view of your construction projects, budgets, teams, and deadlines.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
