import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { auth } from "@/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Metadata for the entire site
export const metadata: Metadata = {
  title: "JobDawg",
  description:
    "Find and track jobs, internships, and opportunities in Athens and beyond.",
};

/** Root layout that wraps every page */
// async so it can check the session once for the navbar
export default async function RootLayout({ children }: { children: ReactNode }) {
  // await the session promise on the server before any html is sent
  const session = await auth();

  // just the username for the welcome msg
  const userName = session?.user?.name ?? null;

  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        {/* navbar shows log in / sign up or welcome + log out */}
        <Navbar userName={userName} />
        <main>{children}</main>
      </body>
    </html>
  );
} // RootLayout
