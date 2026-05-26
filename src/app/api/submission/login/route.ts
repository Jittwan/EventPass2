import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { submissionLoginSchema } from "@/lib/validations";
import { verifyPassword } from "@/lib/password";
import { normalizeReferenceCode } from "@/lib/reference-code";
import { createSubmissionSession } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";

/** POST /api/submission/login — reference code + password -> session cookie. */
export async function POST(req: NextRequest) {
  try {
    const { referenceCode, password } = submissionLoginSchema.parse(await req.json());
    const code = normalizeReferenceCode(referenceCode);

    const registration = await prisma.registration.findUnique({
      where: { referenceCode: code },
      select: { id: true, referenceCode: true, passwordHash: true },
    });

    // One generic error for both cases to avoid leaking which codes exist.
    if (!registration || !(await verifyPassword(password, registration.passwordHash))) {
      throw new ApiError(401, "Invalid reference code or password");
    }

    await createSubmissionSession(registration.id, registration.referenceCode);
    return ok({ referenceCode: registration.referenceCode });
  } catch (err) {
    return handleApiError(err);
  }
}
