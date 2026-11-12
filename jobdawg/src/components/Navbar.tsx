"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./LogoutButton";

// navbar component that displays links based on the state
const publicLinks = [{ href: "/jobs", label: "Find opportunities" }];

// to access private links, user must be logged in
const privateLinks = [
  { href: "/tracker", label: "My tracker" },
  { href: "/tracker/add", label: "Add opportunity" },
  { href: "/preferences", label: "Preferences" },
];

// navbar componnents tha displays the link
// userName comes from auth() in layout.tsx, null means logged out
export default function Navbar({ userName }: { userName: string | null }) {
  const isLoggedIn = Boolean(userName);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // if user is logged in, show private links, otherwise show public links
  const links = isLoggedIn ? [...publicLinks, ...privateLinks] : publicLinks;

  // returns the class for the link 
  function linkClass(href: string) {
    const active = pathname === href;
    return `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-dawg-light text-dawg"
        : "text-neutral-700 hover:bg-neutral-100 hover:text-ink"
    }`;
  } // linkClass

  // render the navbar
  return (
    <header className="sticky top-0 z-50 border-b border-black/5 bg-white/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* the logo goes to find opportunities */}
        <Link
          href="/jobs"
          className="flex items-center gap-2"
          onClick={() => setMenuOpen(false)}
        >
          <Image
            src="/images/bulldog.png"
            alt="JobDawg logo"
            width={470}
            height={404}
            priority
            className="h-auto w-11"
          />
          <span className="text-2xl font-extrabold tracking-tight">
            Job<span className="text-dawg">Dawg</span>
          </span>
        </Link>

        {/* desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass(link.href)}>
              {link.label}
            </Link>
          ))}
        </div>

        {/* desktop auth buttons */}
        <div className="hidden items-center gap-2 md:flex">
          {isLoggedIn ? (
            <>
              <span className="text-sm font-medium text-neutral-700">
                Welcome, <span className="font-semibold text-ink">{userName}</span>
              </span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-dawg hover:bg-dawg-light"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-dawg px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-dawg-dark"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* mobile menu toggle */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-md p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </nav>

      {/* mobile menu */}
      {menuOpen && (
        <div className="border-t border-black/5 bg-white px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={linkClass(link.href)}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            {isLoggedIn ? (
              <div className="flex w-full flex-col gap-2">
                <p className="px-4 text-sm font-medium text-neutral-700">
                  Welcome, <span className="font-semibold text-ink">{userName}</span>
                </p>
                <LogoutButton className="w-full" onLoggedOut={() => setMenuOpen(false)} />
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-full border border-dawg px-5 py-2 text-center text-sm font-semibold text-dawg"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-full bg-dawg px-5 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
} // Navbar
