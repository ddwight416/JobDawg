import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthContext";
import Navbar from "@/components/Navbar";
import { TrackerProvider } from "@/components/TrackerContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "JobDawg",
  description:
    "Find and track jobs, internships, and opportunities in Athens and beyond.",
};

// layout component for the layout of the root app
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthProvider>
          {/* trackerProvider shares the tracker list with every page */}
          <TrackerProvider>
            <Navbar />
            <main>{children}</main>
          </TrackerProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
