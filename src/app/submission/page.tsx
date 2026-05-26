import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSubmissionSession, clearSubmissionSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeRegistration } from "@/lib/registration";
import { SubmissionManager } from "./submission-manager";

export const metadata: Metadata = { title: "Your submission" };

// Not protected by middleware on the exact "/submission" path, so guard here.
export const dynamic = "force-dynamic";

export default async function SubmissionPage() {
  const session = await getSubmissionSession();
  if (!session) redirect("/submission/login");

  const registration = await prisma.registration.findUnique({
    where: { id: session.registrationId },
    include: { documents: { orderBy: { createdAt: "asc" } } },
  });

  if (!registration) {
    await clearSubmissionSession();
    redirect("/submission/login");
  }

  return <SubmissionManager initial={serializeRegistration(registration)} />;
}
