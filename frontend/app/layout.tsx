import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Student Helper AI",
  description:
    "AI study assistant for class timings, glossary terms, study plans, quizzes, and tasks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#FFFFFF] text-[#0A0A0A]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
