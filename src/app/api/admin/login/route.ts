import type { NextRequest } from "next/server";
import { adminLoginSchema } from "@/lib/validations";
import { createAdminSession, verifyAdminCredentials } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";

/** POST /api/admin/login — validate against .env credentials, set cookie. */
export async function POST(req: NextRequest) {
  try {
    const { username, password } = adminLoginSchema.parse(await req.json());
    if (!verifyAdminCredentials(username, password)) {
      throw new ApiError(401, "Invalid username or password");
    }
    await createAdminSession(username);
    return ok({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
