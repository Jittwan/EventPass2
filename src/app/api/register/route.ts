import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { hashPassword } from "@/lib/password";
import { ApiError, handleApiError, ok } from "@/lib/api-response";
import { getStorage } from "@/lib/storage";
import { assertValidUpload, getUploadFiles, toFileInput } from "@/lib/files";
import {
  generateUniqueReferenceCode,
  serializeRegistration,
} from "@/lib/registration";
import { createSubmissionSession } from "@/lib/auth";
import { MAX_FILES_PER_REGISTRATION } from "@/lib/constants";

export const runtime = "nodejs";

/**
 * POST /api/register
 * multipart/form-data: registration fields + `password` + zero or more `files`.
 * Creates the registration, stores files, returns the reference code, and signs
 * the registrant in so they can immediately manage their submission.
 */
export async function POST(req: NextRequest) {
  const storage = getStorage();
  const savedKeys: string[] = [];
  try {
    const form = await req.formData();
    const get = (k: string) => {
      const v = form.get(k);
      return typeof v === "string" ? v : undefined;
    };

    const { password, ...fields } = registerSchema.parse({
      name: get("name"),
      email: get("email"),
      phone: get("phone"),
      organization: get("organization"),
      position: get("position"),
      dietaryRequirement: get("dietaryRequirement"),
      tShirtSize: get("tShirtSize"),
      note: get("note"),
      password: get("password"),
    });

    const files = getUploadFiles(form);
    if (files.length > MAX_FILES_PER_REGISTRATION) {
      throw new ApiError(
        400,
        `Too many files (max ${MAX_FILES_PER_REGISTRATION})`,
      );
    }
    files.forEach(assertValidUpload);

    const [passwordHash, referenceCode] = await Promise.all([
      hashPassword(password),
      generateUniqueReferenceCode(),
    ]);

    // Persist files to storage before the DB write so the row is consistent.
    const documents = [];
    for (const file of files) {
      const { key } = await storage.save(await toFileInput(file));
      savedKeys.push(key);
      documents.push({
        originalName: file.name,
        storageKey: key,
        mimeType: file.type,
        size: file.size,
      });
    }

    const registration = await prisma.registration.create({
      data: {
        ...fields,
        referenceCode,
        passwordHash,
        documents: { create: documents },
      },
      include: { documents: true },
    });

    await createSubmissionSession(registration.id, registration.referenceCode);

    return ok(
      {
        referenceCode: registration.referenceCode,
        registration: serializeRegistration(registration),
      },
      201,
    );
  } catch (err) {
    // Best-effort cleanup of orphaned files if the DB write failed.
    await Promise.all(savedKeys.map((key) => storage.delete(key).catch(() => {})));
    return handleApiError(err);
  }
}
