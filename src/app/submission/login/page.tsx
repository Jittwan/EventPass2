import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { SubmissionLoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in to your submission" };

export default function SubmissionLoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Home
      </Link>
      <SubmissionLoginForm />
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Haven&apos;t registered yet?{" "}
        <Link href="/register" className="font-medium text-foreground hover:underline">
          Register here
        </Link>
      </p>
    </main>
  );
}
