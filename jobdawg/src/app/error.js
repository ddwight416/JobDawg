"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  //page when encountering an error with loading jobs
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-dawg">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-bold">We hit a snag loading this page</h1>
      <p className="mt-3 text-neutral-600">Try again, or head back home.</p>
      <div className="mt-7 flex gap-3">
        <button onClick={() => reset()} className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark">
          Try again
        </button>
        <Link href="/" className="rounded-full border border-dawg px-5 py-2.5 font-semibold text-dawg hover:bg-dawg-light">
          Back home
        </Link>
      </div>
    </section>
  );
}