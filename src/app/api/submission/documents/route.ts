import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSubmission } from "@/lib/auth";
import { getStorage } from "@/lib/storage";
import { assertValidUpload, getUploadFiles, toFileInput } from "@/lib/files";
import { serializeDocument } from "@/lib/registration";
import { ApiError, handleApiError, ok } from "@/lib/api-response";
import { MAX_FILES_PER_REGISTRATION } from "@/lib/constants";

export const runtime = "nodejs";

/** POST /api/submission/documents — add one or more files to the submission. */
export async function POST(req: NextRequest) {
  const storage = getStorage();
  const savedKeys: string[] = [];
  try {
    const session = await requireSubmission();
    const files = getUploadFiles(await req.formData());
    if (files.length === 0) throw new ApiError(400, "No files provided");

    const existing = await prisma.document.count({
      where: { registrationId: session.registrationId },
    });
    if (existing + files.length > MAX_FILES_PER_REGISTRATION) {
      throw new ApiError(
        400,
        `Document limit reached (max ${MAX_FILES_PER_REGISTRATION})`,
      );
    }
    files.forEach(assertValidUpload);

    const created = [];
    for (const file of files) {
      const { key } = await storage.save(await toFileInput(file));
      savedKeys.push(key);
      const doc = await prisma.document.create({
        data: {
          registrationId: session.registrationId,
          originalName: file.name,
          storageKey: key,
          mimeType: file.type,
          size: file.size,
        },
      });
      created.push(serializeDocument(doc));
    }

    return ok({ documents: created }, 201);
  } catch (err) {
    await Promise.all(savedKeys.map((key) => storage.delete(key).catch(() => {})));
    return handleApiError(err);
  }
}
