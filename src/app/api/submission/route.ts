import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateRegistrationSchema } from "@/lib/validations";
import { hashPassword } from "@/lib/password";
import { requireSubmission } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/api-response";
import { serializeRegistration } from "@/lib/registration";

export const runtime = "nodejs";

/** GET /api/submission — the signed-in registrant's own data. */
export async function GET() {
  try {
    const session = await requireSubmission();
    const registration = await prisma.registration.findUnique({
      where: { id: session.registrationId },
      include: { documents: { orderBy: { createdAt: "asc" } } },
    });
    if (!registration) throw new ApiError(404, "Registration not found");
    return ok({ registration: serializeRegistration(registration) });
  } catch (err) {
    return handleApiError(err);
  }
}

/** PATCH /api/submission — edit fields and optionally change the password. */
export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSubmission();
    const { newPassword, ...fields } = updateRegistrationSchema.parse(await req.json());

    const registration = await prisma.registration.update({
      where: { id: session.registrationId },
      data: {
        ...fields,
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
      },
      include: { documents: { orderBy: { createdAt: "asc" } } },
    });

    return ok({ registration: serializeRegistration(registration) });
  } catch (err) {
    return handleApiError(err);
  }
}
