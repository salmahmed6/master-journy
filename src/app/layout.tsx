import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Master Class 2026 | Mansoura University",
    template: "%s | Master Class 2026"
  },
  description:
    "The official class website of Master Class 2026, Master's in Computer Science at Mansoura University."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
