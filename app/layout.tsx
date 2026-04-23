import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://team-standup-analyzer.app"),
  title: "Team Standup Analyzer | Analyze daily standup patterns for team health",
  description:
    "Track standup attendance, blocker frequency, and completion consistency to detect burnout risks and delivery friction before velocity drops.",
  keywords: [
    "standup analytics",
    "engineering team health",
    "burnout detection",
    "scrum analytics",
    "remote team management"
  ],
  openGraph: {
    type: "website",
    title: "Team Standup Analyzer",
    description:
      "Turn standup updates into team-health insights with blocker trends, attendance signals, and execution metrics.",
    url: "https://team-standup-analyzer.app",
    siteName: "Team Standup Analyzer"
  },
  twitter: {
    card: "summary_large_image",
    title: "Team Standup Analyzer",
    description:
      "Stop flying blind on team health. Monitor standup attendance, blockers, and completion trends from one dashboard."
  },
  alternates: {
    canonical: "/"
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
