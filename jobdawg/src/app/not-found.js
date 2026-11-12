import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <Image
        src="/images/bulldog.png"
        alt="JobDawg bulldog"
        width={470}
        height={404}
        className="h-auto w-28 grayscale"
      />
      <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-dawg">404</p>
      <h1 className="mt-2 text-3xl font-bold">This page went fetching and never came back</h1>
      <p className="mt-3 text-neutral-600">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/" className="rounded-full border border-dawg px-5 py-2.5 font-semibold text-dawg hover:bg-dawg-light">
          Back home
        </Link>
        <Link href="/jobs" className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark">
          Find opportunities
        </Link>
      </div>
    </section>
  );
}