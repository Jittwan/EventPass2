import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-response";
import { generateNameTagPdf } from "@/lib/pdf";

export const runtime = "nodejs";

function asciiFilename(referenceCode: string): string {
  return `name-tag-${referenceCode}.pdf`.replace(/[^\x20-\x7e]/g, "_");
}

/**
 * GET /api/admin/registrations/[id]/nametag
 * Admin-only. Renders and streams a printable name-tag PDF for the registration.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const registration = await prisma.registration.findUnique({
      where: { id },
      select: { name: true, organization: true, position: true, referenceCode: true },
    });
    if (!registration) throw new ApiError(404, "Registration not found");

    const pdf = await generateNameTagPdf({
      name: registration.name,
      organization: registration.organization,
      position: registration.position,
      referenceCode: registration.referenceCode,
    });

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdf.byteLength),
        "Content-Disposition": `attachment; filename="${asciiFilename(registration.referenceCode)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
