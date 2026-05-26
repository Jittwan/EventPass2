import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { registrationListQuerySchema } from "@/lib/validations";
import { buildPaginatedResult, paginationSkipTake } from "@/lib/pagination";
import { handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/registrations — paginated list with optional search (`q`). */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const params = registrationListQuerySchema.parse(
      Object.fromEntries(new URL(req.url).searchParams),
    );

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
          position: true,
          createdAt: true,
          _count: { select: { documents: true } },
        },
      }),
      prisma.registration.count({ where }),
    ]);

    const data = rows.map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      name: r.name,
      email: r.email,
      phone: r.phone,
      organization: r.organization,
      position: r.position,
      createdAt: r.createdAt,
      documentCount: r._count.documents,
    }));

    return ok(buildPaginatedResult(data, total, params));
  } catch (err) {
    return handleApiError(err);
  }
}
