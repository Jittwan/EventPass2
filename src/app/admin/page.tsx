import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registrationListQuerySchema } from "@/lib/validations";
import { paginationSkipTake } from "@/lib/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";
import { EVENT_NAME } from "@/lib/constants";
import { LogoutButton } from "./logout-button";

export const metadata: Metadata = { title: "Registrations" };
export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await getAdminSession())) redirect("/admin/login");

  const raw = await searchParams;
  const params = registrationListQuerySchema.parse({
    page: raw.page,
    pageSize: raw.pageSize,
    q: raw.q,
  });

  const where: Prisma.RegistrationWhereInput = params.q
    ? {
        OR: [
          { name: { contains: params.q, mode: "insensitive" } },
          { email: { contains: params.q, mode: "insensitive" } },
          { phone: { contains: params.q, mode: "insensitive" } },
          { organization: { contains: params.q, mode: "insensitive" } },
          { position: { contains: params.q, mode: "insensitive" } },
          { referenceCode: { contains: params.q, mode: "insensitive" } },
        ],
      }
    : {};

  const [rows, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...paginationSkipTake(params),
      select: {
        id: true,
        referenceCode: true,
        name: true,
        email: true,
        phone: true,
        organization: true,
        createdAt: true,
        _count: { select: { documents: true } },
      },
    }),
    prisma.registration.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const pageHref = (page: number) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> {EVENT_NAME}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Registrations</h1>
          <p className="text-sm text-muted-foreground">{total} total</p>
        </div>
        <LogoutButton />
      </div>

      <form action="/admin" method="get" className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search name, email, phone, organization, reference code…"
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
        {params.q && (
          <Button asChild variant="outline">
            <Link href="/admin">Clear</Link>
          </Button>
        )}
      </form>

      {rows.length === 0 ? (
        <EmptyState
          title="No registrations found"
          description={params.q ? "Try a different search." : "Registrations will appear here."}
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-center">Docs</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link href={`/admin/registrations/${r.id}`} className="font-medium hover:underline">
                      {r.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">{r.phone}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.email}</TableCell>
                  <TableCell>{r.organization}</TableCell>
                  <TableCell>
                    <span className="font-mono text-xs">{r.referenceCode}</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={r._count.documents > 0 ? "secondary" : "outline"}>
                      {r._count.documents}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(r.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/admin/registrations/${r.id}`}>View</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {params.page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" disabled={params.page <= 1}>
              <Link href={pageHref(params.page - 1)} aria-disabled={params.page <= 1}>
                <ChevronLeft className="h-4 w-4" /> Prev
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" disabled={params.page >= totalPages}>
              <Link href={pageHref(params.page + 1)} aria-disabled={params.page >= totalPages}>
                Next <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
