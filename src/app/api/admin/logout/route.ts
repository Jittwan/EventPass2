import { clearAdminSession } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";

/** POST /api/admin/logout — clear the admin session cookie. */
export async function POST() {
  try {
    await clearAdminSession();
    return ok({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
