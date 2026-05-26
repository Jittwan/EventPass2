import { clearSubmissionSession } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api-response";

export const runtime = "nodejs";

/** POST /api/submission/logout — clear the submission session cookie. */
export async function POST() {
  try {
    await clearSubmissionSession();
    return ok({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
