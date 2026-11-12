import Link from "next/link";

/** Shows the sign in card for logged out users */
export default function AccessRequired() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-dawg">
        JobDawg tracker
      </p>
      <h1 className="mt-3 text-3xl font-bold">Sign in to view your tracker</h1>
      <p className="mt-3 text-neutral-600">
        Log in or create an account to add and track opportunities.
      </p>
      <div className="mt-7 flex gap-3">
        <Link
          href="/login"
          className="rounded-full border border-dawg px-5 py-2.5 font-semibold text-dawg hover:bg-dawg-light"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark"
        >
          Sign up
        </Link>
      </div>
    </section>
  );
} // AccessRequired
