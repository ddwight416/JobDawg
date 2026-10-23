"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";

const emptyForm = { name: "", email: "", password: "" };

// Shared login/signup form. Real auth isn't required yet, so submitting just
// flips isLoggedIn to true so the navbar switches to "Sign Out".
export default function AuthCard({ mode }) {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const isLogin = mode === "login";

  // change handler
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // submit handler
  function handleSubmit(e) {
    e.preventDefault();
    console.log(`${mode} submitted:`, { name: form.name, email: form.email });
    setForm(emptyForm);
    login();
    router.push("/");
  }

  // shared input class
  const inputClass =
    "mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";

  // render items
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold">
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>

        <div className="mt-6 space-y-4">
          {!isLogin && (
            <label className="block text-sm font-medium">
              Name
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </label>
          )}
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@uga.edu"
              required
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-6 w-full rounded-full bg-dawg py-3 font-semibold text-white transition-colors hover:bg-dawg-dark"
        >
          {isLogin ? "Log in" : "Sign up"}
        </button>
        <p className="mt-4 text-center text-sm text-neutral-600">
          {isLogin ? "New to JobDawg? " : "Already have an account? "}
          <Link
            href={isLogin ? "/signup" : "/login"}
            className="font-semibold text-dawg hover:underline"
          >
            {isLogin ? "Sign up" : "Log in"}
          </Link>
        </p>
      </form>
    </div>
  );
}
