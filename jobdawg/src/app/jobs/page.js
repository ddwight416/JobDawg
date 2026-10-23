"use client";
import Joblist from "@/components/Joblist";
import jobs from "./jobs";
import Link from "next/link";
import AccessRequired from "@/components/AccessRequired";
import { useAuth } from "@/components/AuthContext";

export default function JobsPage() {
  const {isLoggedIn} = useAuth();
   if (!isLoggedIn) {
      return <AccessRequired />;
    }
  
  return (
    <main className="min-h-screen bg-cream px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-extrabold text-gray-900">Find opportunities</h1>
        <p className="mt-2 text-gray-600">
          Jobs, internships, and volunteer roles in Athens and beyond.
        </p>
        <div className="mt-8">
          <Joblist jobs={jobs} />
        </div>
      </div>
    </main>
  );
}