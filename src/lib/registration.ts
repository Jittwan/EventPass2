import type { Document, Registration } from "@prisma/client";
import { prisma } from "./prisma";
import { generateReferenceCode } from "./reference-code";

export type RegistrationWithDocuments = Registration & { documents: Document[] };

/** Public shape of a document (no storage internals leaked). */
export function serializeDocument(doc: Document) {
  return {
    id: doc.id,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    size: doc.size,
    url: `/api/files/${doc.id}`,
    createdAt: doc.createdAt,
  };
}

/** Public shape of a registration — never includes the password hash. */
export function serializeRegistration(reg: RegistrationWithDocuments) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = reg;
  return { ...rest, documents: reg.documents.map(serializeDocument) };
}

export type PublicRegistration = ReturnType<typeof serializeRegistration>;

/** Generate a reference code guaranteed unique against existing rows. */
export async function generateUniqueReferenceCode(maxTries = 6): Promise<string> {
  for (let i = 0; i < maxTries; i++) {
    const code = generateReferenceCode();
    const existing = await prisma.registration.findUnique({
      where: { referenceCode: code },
      select: { id: true },
    });
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique reference code");
}
