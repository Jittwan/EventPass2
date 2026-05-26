import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { RegisterForm } from "./register-form";
import { EVENT_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> Home
      </Link>
      <h1 className="mb-1 text-2xl font-bold tracking-tight">Register for {EVENT_NAME}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        It takes a couple of minutes. You can come back and edit everything later.
      </p>
      <RegisterForm />
    </main>
  );
}
