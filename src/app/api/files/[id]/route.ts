import { prisma } from "@/lib/prisma";
import { getAdminSession, getSubmissionSession } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { ApiError, handleApiError } from "@/lib/api-response";

export const runtime = "nodejs";

function contentDisposition(name: string, download: boolean): string {
  const type = download ? "attachment" : "inline";
  const fallback = name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * GET /api/files/[id] — stream a stored document.
 * Authorized for the admin, or the registrant who owns the document.
 * Add `?download=1` to force a download instead of inline preview.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw new ApiError(404, "File not found");

    const admin = await getAdminSession();
    if (!admin) {
      const sub = await getSubmissionSession();
      if (!sub || sub.registrationId !== doc.registrationId) {
        throw new ApiError(403, "Not authorized to access this file");
      }
    }

    let buffer: Buffer;
    try {
      buffer = await getStorage().read(doc.storageKey);
    } catch {
      throw new ApiError(404, "File contents are no longer available");
    }

    const download = new URL(req.url).searchParams.get("download") === "1";
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": contentDisposition(doc.originalName, download),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
