import { prisma } from "@/lib/prisma";
import { requireSubmission } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { ApiError, handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";

/** DELETE /api/submission/documents/[id] — remove one of the user's files. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSubmission();
    const { id } = await params;

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc || doc.registrationId !== session.registrationId) {
      throw new ApiError(404, "Document not found");
    }

    // Remove from storage first (best-effort), then the row.
    await getStorage().delete(doc.storageKey).catch(() => {});
    await prisma.document.delete({ where: { id } });

    return ok({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
