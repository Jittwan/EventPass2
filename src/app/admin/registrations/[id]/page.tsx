import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Download, FileText, IdCard } from "lucide-react";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { LogoutButton } from "../../logout-button";

export const metadata: Metadata = { title: "Registration detail" };
export const dynamic = "force-dynamic";

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value?.trim() ? value : <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

export default async function RegistrationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await getAdminSession())) redirect("/admin/login");

  const { id } = await params;
  const reg = await prisma.registration.findUnique({
    where: { id },
    include: { documents: { orderBy: { createdAt: "asc" } } },
  });
  if (!reg) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> All registrations
        </Link>
        <LogoutButton />
      </div>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{reg.name}</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="secondary" className="font-mono">
              {reg.referenceCode}
            </Badge>
            registered {formatDateTime(reg.createdAt)}
          </p>
        </div>
        <Button asChild>
          {/* Opens the generated PDF; downloads as an attachment. */}
          <a href={`/api/admin/registrations/${reg.id}/nametag`}>
            <IdCard className="h-4 w-4" /> Download name tag
          </a>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" value={reg.email} />
            <Field label="Phone" value={reg.phone} />
            <Field label="Organization" value={reg.organization} />
            <Field label="Position" value={reg.position} />
            <Field label="Dietary requirement" value={reg.dietaryRequirement} />
            <Field label="T-shirt size" value={reg.tShirtSize} />
            <div className="sm:col-span-2">
              <Field label="Note" value={reg.note} />
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>{reg.documents.length} uploaded</CardDescription>
        </CardHeader>
        <CardContent>
          {reg.documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No documents"
              description="This registrant has not uploaded any documents."
            />
          ) : (
            <ul className="divide-y rounded-md border">
              {reg.documents.map((doc) => (
                <li key={doc.id} className="flex items-center gap-3 p-3 text-sm">
                  <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{doc.originalName}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(doc.size)} · {doc.mimeType}
                    </p>
                  </div>
                  <a
                    href={`/api/files/${doc.id}?download=1`}
                    className="shrink-0 rounded p-1.5 text-muted-foreground hover:text-foreground"
                    aria-label={`Download ${doc.originalName}`}
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
