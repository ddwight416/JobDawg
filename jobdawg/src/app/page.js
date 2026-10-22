"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/components/AuthContext";

export default function SplashPage() {
  const { isLoggedIn } = useAuth();

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden">
      {/* Blurred copy fills the sides so the full photo can show uncropped */}
      <Image
        src="/images/arch-north-campus.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="scale-110 object-cover blur-2xl grayscale"
      />
      {/* Largest 3:4 box that fits the hero, so the whole Arch is always visible */}
      <div className="absolute left-1/2 top-1/2 aspect-[3/4] w-[min(100%,calc((100svh-4rem)*0.75))] -translate-x-1/2 -translate-y-1/2 [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent),linear-gradient(to_bottom,transparent,black_6%,black_95%,transparent)]">
        <Image
          src="/images/arch-north-campus.jpg"
          alt="The UGA Arch on North Campus"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 75vh"
          className="object-cover grayscale"
        />
      </div>
      {/* White fog on the left fading into Georgia red on the bottom right */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/95 via-white/70 to-dawg/55" />

      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
        <Image
          src="/images/bulldog.png"
          alt="Georgia Bulldog logo"
          width={470}
          height={404}
          priority
          className="h-auto w-32 drop-shadow-md sm:w-36"
        />
        <h1 className="mt-6 text-6xl font-extrabold tracking-tight sm:text-7xl">
          Job<span className="text-dawg">Dawg</span>
        </h1>
        <p className="mt-5 max-w-md text-lg text-neutral-900">
          Find and track jobs, internships, and opportunities in Athens and
          beyond.
        </p>
        <Link
          href={isLoggedIn ? "/tracker" : "/signup"}
          className="mt-8 rounded-full bg-dawg px-8 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-dawg-dark"
        >
          Get Started &rarr;
        </Link>
      </div>

      <p className="absolute bottom-2 right-3 z-10 text-[10px] text-white/80">
        Photo: &ldquo;ArchUGA4&rdquo; by Chuck, CC BY-SA 2.0, via Wikimedia Commons
      </p>
    </section>
  );
}
